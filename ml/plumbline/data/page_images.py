"""Page images for the app's viewer, with personal data boxed out, and the citation spans the viewer
highlights (ADR-035).

The database text is scrubbed of emails and phone numbers (``clean.scrub_pii``); a rendered page would
show them again. So every page image is redacted with the same two patterns, located on the page:
text-layer pages through the PDF's character boxes, OCR'd pages through Tesseract's word boxes. A page
is published only when its image redactions are at least the number of scrubs in its text. Otherwise it
gets no image and the viewer shows the text alone (fail closed).

Spans are character ranges of a page's stored text plus where they sit on the image:
  section_heading   the line that opens a spec section
  sheet_number      a drawing's sheet number in its title block
  rfi_question      a bidder question in its addendum
M2 adds retrieval chunks as ``chunk`` spans in the same table.

    uv run python -m plumbline.data.page_images render data/manifests/wa_state_parks.json
    uv run python -m plumbline.data.page_images upload        # to Supabase Storage (service role)
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import os
import re
import shutil
import subprocess
import urllib.request
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from pathlib import Path

import psycopg
import pypdfium2 as pdfium
from PIL import Image, ImageDraw, ImageStat
from psycopg.rows import DictRow

from plumbline.data.clean import EMAIL, PHONE
from plumbline.data.fetch import local_path
from plumbline.docs.pdf import OCR_DPI
from plumbline.logging import configure_logging, get_logger

log = get_logger(__name__)

ROOT = Path(__file__).resolve().parents[3]
OUT_ROOT = ROOT / "data" / "derived" / "page_images"
BUCKET = "page-images"
LONG_EDGE = {"drawing_set": 3600}  # drawings carry 6-8 pt text: ~106 dpi on a 34x22 in sheet
DEFAULT_LONG_EDGE = 1600  # letter pages at ~145 dpi
WEBP_QUALITY = 60
COLOR_SATURATION = 12  # mean HSV saturation above which a page keeps its colour (revision clouds, maps)
PAD = 0.0025  # redaction boxes grow by this fraction of the page on every side

Box = tuple[float, float, float, float]  # x0, y0, x1, y1 as fractions of the displayed page, top-left origin


# Geometry ---------------------------------------------------------------------------------------------
def to_display(box: Box, rotation: int) -> Box:
    """A box in unrotated page fractions → the same box on the page as displayed (PDF /Rotate is
    clockwise)."""
    x0, y0, x1, y1 = box
    if rotation == 90:
        return (1 - y1, x0, 1 - y0, x1)
    if rotation == 180:
        return (1 - x1, 1 - y1, 1 - x0, 1 - y0)
    if rotation == 270:
        return (y0, 1 - x1, y1, 1 - x0)
    return box


def pdf_rect_to_fraction(rect: Sequence[float], crop: Sequence[float]) -> Box:
    """(left, bottom, right, top) in PDF points → unrotated fractions with a top-left origin."""
    left, bottom, right, top = rect
    cl, cb, cr, ct = crop
    w, h = cr - cl, ct - cb
    return ((left - cl) / w, (ct - top) / h, (right - cl) / w, (ct - bottom) / h)


def union_by_line(boxes: Iterable[Box]) -> list[Box]:
    """Merge character or word boxes into one box per text line (boxes whose vertical centres are
    within half a line height of each other)."""
    lines: list[list[float]] = []
    for x0, y0, x1, y1 in sorted(boxes, key=lambda b: (round((b[1] + b[3]) / 2, 3), b[0])):
        if x1 <= x0 or y1 <= y0:
            continue
        mid, height = (y0 + y1) / 2, y1 - y0
        for line in lines:
            if abs(mid - (line[1] + line[3]) / 2) <= max(height, line[3] - line[1]) / 2:
                line[0], line[1] = min(line[0], x0), min(line[1], y0)
                line[2], line[3] = max(line[2], x1), max(line[3], y1)
                break
        else:
            lines.append([x0, y0, x1, y1])
    return [(a, b, c, d) for a, b, c, d in lines]


def clamp(box: Box, pad: float = 0.0) -> Box:
    x0, y0, x1, y1 = box
    return (max(0.0, x0 - pad), max(0.0, y0 - pad), min(1.0, x1 + pad), min(1.0, y1 + pad))


# Personal data ---------------------------------------------------------------------------------------
def pii_spans(text: str) -> list[tuple[int, int]]:
    """Character ranges ``scrub_pii`` would replace: emails, then phone numbers outside them."""
    emails = [m.span() for m in EMAIL.finditer(text)]
    phones = [m.span() for m in PHONE.finditer(text) if not any(s <= m.start() < e for s, e in emails)]
    return sorted(emails + phones)


@dataclass(frozen=True)
class Word:
    text: str
    line: tuple[int, int, int, int]
    box: Box  # fractions of the OCR image


def tesseract_words(image: Image.Image, binary: str = "tesseract") -> list[Word]:
    """Words with boxes from Tesseract, using the same settings as the M1 OCR (psm 1, 300 dpi)."""
    found = shutil.which(binary)
    if not found:
        raise RuntimeError("tesseract is not installed")
    buf = io.BytesIO()
    image.save(buf, format="PNG")
    out = subprocess.run(
        [found, "stdin", "stdout", "--psm", "1", "-l", "eng", "tsv"],
        input=buf.getvalue(),
        capture_output=True,
        check=True,
    ).stdout.decode("utf-8", "replace")
    words: list[Word] = []
    w, h = image.size
    for row in csv.DictReader(io.StringIO(out), delimiter="\t", quoting=csv.QUOTE_NONE):
        text = (row.get("text") or "").strip()
        if row.get("level") != "5" or not text:
            continue
        left, top, width, height = (int(row[k]) for k in ("left", "top", "width", "height"))
        key = (int(row["page_num"]), int(row["block_num"]), int(row["par_num"]), int(row["line_num"]))
        words.append(Word(text, key, (left / w, top / h, (left + width) / w, (top + height) / h)))
    return words


def ocr_pii_boxes(words: Sequence[Word]) -> tuple[int, list[Box]]:
    """Find PII in OCR text line by line (lines are rebuilt exactly as the M1 OCR text was) and return
    the match count and the boxes of the words each match touches."""
    lines: dict[tuple[int, int, int, int], list[Word]] = {}
    for word in words:
        lines.setdefault(word.line, []).append(word)
    count, boxes = 0, []
    for _, line_words in sorted(lines.items()):
        text, starts = "", []
        for word in line_words:
            if text:
                text += " "
            starts.append(len(text))
            text += word.text
        for s, e in pii_spans(text):
            count += 1
            hit = [
                wd.box for wd, ws in zip(line_words, starts, strict=True) if ws < e and ws + len(wd.text) > s
            ]
            boxes.extend(union_by_line(hit))
    return count, boxes


# Text layer -----------------------------------------------------------------------------------------
@dataclass
class TextLayer:
    """A page's text layer with character boxes, in displayed-page fractions."""

    page: pdfium.PdfPage
    textpage: pdfium.PdfTextPage = field(init=False)
    raw: str = field(init=False)

    def __post_init__(self) -> None:
        self.textpage = self.page.get_textpage()
        self.raw = self.textpage.get_text_range()
        self.crop = self.page.get_cropbox() or (0.0, 0.0, *self.page.get_size())
        self.rotation = self.page.get_rotation()

    def char_boxes(self, start: int, end: int) -> list[Box]:
        boxes = []
        for i in range(start, end):
            rect = self.textpage.get_charbox(i)
            if rect[2] > rect[0] and rect[3] > rect[1]:
                boxes.append(to_display(pdf_rect_to_fraction(rect, self.crop), self.rotation))
        return union_by_line(boxes)

    def find(self, needle: str, after: int = 0) -> tuple[int, int] | None:
        """Character range of the first occurrence of ``needle`` at or after ``after``."""
        needle = needle.strip()
        if not needle:
            return None
        searcher = self.textpage.search(needle, index=after, match_case=True)
        try:
            hit = searcher.get_next()
        finally:
            searcher.close()
        return (hit[0], hit[0] + hit[1]) if hit else None

    def boxes_for_text(self, snippet: str) -> list[Box]:
        """Boxes for a passage of stored page text, found line by line in order. Lines the text layer
        doesn't contain verbatim (e.g. ones with a scrubbed phone number) are skipped."""
        boxes, cursor = [], 0
        for line in snippet.splitlines():
            if len(line.strip()) < 3 or "[phone]" in line or "[email]" in line:
                continue
            hit = self.find(line, cursor)
            if hit:
                boxes.extend(self.char_boxes(*hit))
                cursor = hit[1]
        return boxes

    def close(self) -> None:
        self.textpage.close()


# Spans ----------------------------------------------------------------------------------------------
def csi_pattern(number: str) -> re.Pattern[str]:
    parts = number.replace(".", " . ").split()
    return re.compile(r"(?<!\d)" + r"\s*".join(re.escape(p) for p in parts) + r"(?!\d)")


def line_around(text: str, start: int, end: int) -> tuple[int, int]:
    """Expand a range to the full line(s) it sits on, without the trailing newline."""
    s = text.rfind("\n", 0, start) + 1
    e = text.find("\n", end)
    return s, (len(text) if e == -1 else e)


def heading_span(text: str, csi_number: str) -> tuple[int, int] | None:
    """The line that opens a section: "SECTION 22 14 26 ..." when printed, else the first line that
    carries the number (often the page footer, "... - 221426 - 1")."""
    number = csi_pattern(csi_number).pattern
    m = re.search(r"SECTION\s+" + number, text, re.IGNORECASE) or re.search(number, text)
    return line_around(text, *m.span()) if m else None


def question_span(text: str, question: str) -> tuple[int, int] | None:
    """Where a bidder question sits in its addendum page: its first words, through its last words if
    they are on the same page, otherwise to the end of the page."""
    words = question.split()
    if len(words) < 3:
        return None
    head = re.compile(r"\s+".join(re.escape(w) for w in words[:8]))
    m = head.search(text)
    if not m:
        return None
    tail = re.compile(r"\s+".join(re.escape(w) for w in words[-5:]))
    t = tail.search(text, m.start())
    return m.start(), (t.end() if t else len(text))


def word_occurrences(text: str, token: str) -> list[tuple[int, int]]:
    return [m.span() for m in re.finditer(r"(?<![\w.-])" + re.escape(token) + r"(?![\w-])", text)]


# Rendering ------------------------------------------------------------------------------------------
def render_page(page: pdfium.PdfPage, long_edge: int) -> Image.Image:
    w, h = page.get_size()
    image = page.render(scale=long_edge / max(w, h)).to_pil().convert("RGB")  # pyright: ignore[reportArgumentType]
    saturation = ImageStat.Stat(image.convert("HSV").getchannel("S")).mean[0]
    return image if saturation > COLOR_SATURATION else image.convert("L")


def redact(image: Image.Image, boxes: Iterable[Box]) -> Image.Image:
    draw = ImageDraw.Draw(image)
    w, h = image.size
    for x0, y0, x1, y1 in (clamp(b, PAD) for b in boxes):
        draw.rectangle((x0 * w, y0 * h, x1 * w, y1 * h), fill=0)
    return image


@dataclass
class PageResult:
    found: int  # PII matches located on the page
    expected: int  # scrubs recorded for the page's text
    published: bool


def process_document(
    conn: psycopg.Connection[DictRow], document: dict, pdf_path: Path, out_root: Path
) -> list[PageResult]:
    pdf = pdfium.PdfDocument(str(pdf_path))
    pages = conn.execute(
        "select id, page_no, text, method, pii_redactions from pages where document_id = %s order by page_no",
        (document["id"],),
    ).fetchall()
    long_edge = LONG_EDGE.get(document["kind"], DEFAULT_LONG_EDGE)
    out_dir = out_root / str(document["id"])
    out_dir.mkdir(parents=True, exist_ok=True)
    results: list[PageResult] = []
    spans: list[tuple] = []
    targets = _span_targets(conn, document)
    try:
        for row in pages:
            page = pdf[row["page_no"] - 1]
            layer = TextLayer(page) if row["method"] == "text_layer" else None
            try:
                if layer:
                    hits = pii_spans(layer.raw)
                    boxes = [b for s, e in hits for b in layer.char_boxes(s, e)]
                    found = len(hits)
                elif row["method"] == "ocr":
                    gray = page.render(scale=OCR_DPI / 72).to_pil().convert("L")  # pyright: ignore[reportArgumentType]
                    # Tesseract reads the rendered (already rotated) page, so its boxes are display boxes.
                    found, boxes = ocr_pii_boxes(tesseract_words(gray))
                else:
                    found, boxes = 0, []
                ok = found >= row["pii_redactions"]
                if ok:
                    image = redact(render_page(page, long_edge), boxes)
                    name = f"{row['page_no']:04d}.webp"
                    image.save(out_dir / name, "WEBP", quality=WEBP_QUALITY, method=6)
                    conn.execute(
                        "update pages set image_path = %s, image_width = %s, image_height = %s,"
                        " image_redactions = %s where id = %s",
                        (f"{document['id']}/{name}", image.width, image.height, found, row["id"]),
                    )
                else:
                    conn.execute(
                        "update pages set image_path = null, image_width = null, image_height = null,"
                        " image_redactions = %s where id = %s",
                        (found, row["id"]),
                    )
                    log.warning(
                        "page image withheld: fewer redactions than text scrubs",
                        extra={
                            "document": document["title"],
                            "page": row["page_no"],
                            "found": found,
                            "expected": row["pii_redactions"],
                        },
                    )
                results.append(PageResult(found, row["pii_redactions"], ok))
                spans.extend(_page_spans(row, layer, targets.get(row["page_no"], [])))
            finally:
                if layer:
                    layer.close()
    finally:
        pdf.close()
    page_ids = [r["id"] for r in pages]
    conn.execute("delete from page_spans where page_id = any(%s) and kind <> 'chunk'", (page_ids,))
    with conn.cursor() as cur:
        cur.executemany(
            "insert into page_spans (page_id, kind, ref_id, char_start, char_end, boxes)"
            " values (%s, %s, %s, %s, %s, %s) on conflict do nothing",
            spans,
        )
    return results


def _span_targets(conn: psycopg.Connection[DictRow], document: dict) -> dict[int, list[tuple[str, str, str]]]:
    """(kind, ref_id, what to find) per page number."""
    targets: dict[int, list[tuple[str, str, str]]] = {}
    if document["kind"] == "spec_book":
        rows = conn.execute(
            "select id, csi_number, page_start from spec_sections where document_id = %s", (document["id"],)
        ).fetchall()
        for r in rows:
            targets.setdefault(r["page_start"], []).append(("section_heading", r["id"], r["csi_number"]))
    elif document["kind"] == "drawing_set":
        rows = conn.execute(
            "select id, sheet_number, page_no from sheets"
            " where document_id = %s and sheet_number is not null",
            (document["id"],),
        ).fetchall()
        for r in rows:
            targets.setdefault(r["page_no"], []).append(("sheet_number", r["id"], r["sheet_number"]))
    elif document["kind"] == "addendum":
        rows = conn.execute(
            "select id, question, source_page from rfis"
            " where source_document_id = %s and source_page is not null",
            (document["id"],),
        ).fetchall()
        for r in rows:
            targets.setdefault(r["source_page"], []).append(("rfi_question", r["id"], r["question"]))
    return targets


def _page_spans(row: dict, layer: TextLayer | None, targets: list[tuple[str, str, str]]) -> list[tuple]:
    text: str = row["text"]
    out = []
    for kind, ref_id, what in targets:
        boxes: list[Box] = []
        if kind == "section_heading":
            span = heading_span(text, what)
            if span and layer:
                boxes = layer.boxes_for_text(text[span[0] : span[1]])
        elif kind == "rfi_question":
            span = question_span(text, what)
            if span and layer:
                boxes = layer.boxes_for_text(text[span[0] : span[1]])
        else:
            found = word_occurrences(text, what)
            span = found[-1] if found else None
            if span and layer:
                # The title block is usually bottom right: take the occurrence furthest down and right.
                hits, cursor = [], 0
                while (hit := layer.find(what, cursor)) is not None:
                    hits.append(hit)
                    cursor = hit[1]
                placed = [(layer.char_boxes(*h), i) for i, h in enumerate(hits)]
                placed = [(b, i) for b, i in placed if b]
                if placed:
                    best, index = max(placed, key=lambda p: p[0][0][2] + p[0][0][3])
                    boxes = best
                    if len(hits) == len(found):
                        span = found[index]
        if span:
            out.append(
                (
                    row["id"],
                    kind,
                    ref_id,
                    span[0],
                    span[1],
                    json.dumps([[round(v, 5) for v in b] for b in boxes]),
                )
            )
    return out


# Commands ---------------------------------------------------------------------------------------------
def render_all(conn: psycopg.Connection[DictRow], manifest_path: Path, out_root: Path = OUT_ROOT) -> dict:
    manifest = json.loads(manifest_path.read_text())
    by_sha = {e["sha256"]: e for e in manifest["files"]}
    documents = conn.execute(
        "select d.id, d.kind, d.title, d.sha256 from documents d join projects p on p.id = d.project_id"
        " where not d.is_synthetic and not p.is_synthetic order by d.title"
    ).fetchall()
    summary = {"documents": 0, "pages": 0, "published": 0, "withheld": 0, "redactions": 0}
    for document in documents:
        entry = by_sha.get(document["sha256"])
        if not entry:
            log.warning("document not in manifest", extra={"document": document["title"]})
            continue
        with conn.transaction():
            results = process_document(conn, document, local_path(manifest, entry), out_root)
        summary["documents"] += 1
        summary["pages"] += len(results)
        summary["published"] += sum(r.published for r in results)
        summary["withheld"] += sum(not r.published for r in results)
        summary["redactions"] += sum(r.found for r in results if r.published)
        log.info("rendered", extra={"document": document["title"], "pages": len(results)})
    return summary


def upload_all(conn: psycopg.Connection[DictRow], out_root: Path = OUT_ROOT) -> int:
    """Upload published page images to Supabase Storage. Needs SUPABASE_URL and the service role key
    (a worker credential: never in the app)."""
    base = os.environ["SUPABASE_URL"].rstrip("/")
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    rows = conn.execute(
        "select image_path from pages where image_path is not null order by image_path"
    ).fetchall()
    for row in rows:
        body = (out_root / row["image_path"]).read_bytes()
        req = urllib.request.Request(
            f"{base}/storage/v1/object/{BUCKET}/{row['image_path']}",
            data=body,
            method="POST",
            headers={
                "Authorization": f"Bearer {key}",
                "apikey": key,
                "Content-Type": "image/webp",
                "x-upsert": "true",
                "Cache-Control": "max-age=31536000",
            },
        )
        with urllib.request.urlopen(req) as resp:
            resp.read()
    return len(rows)


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    sub = parser.add_subparsers(dest="command", required=True)
    r = sub.add_parser("render", help="render, redact and anchor spans for every real document")
    r.add_argument("manifest", type=Path)
    sub.add_parser("upload", help="upload rendered images to Supabase Storage")
    args = parser.parse_args()
    configure_logging("INFO")
    from psycopg.rows import dict_row

    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True, row_factory=dict_row) as conn:  # type: ignore[arg-type]
        if args.command == "render":
            print(json.dumps(render_all(conn, args.manifest), indent=2))  # type: ignore[arg-type]
        else:
            print(f"uploaded {upload_all(conn)} images")  # type: ignore[arg-type]


if __name__ == "__main__":
    main()
