"""OCR engine evaluation (ADR-015): character error rate, word F1 and identifier recall per engine.

Two sets, reported separately:

* **A, degraded born-digital pages.** Pages that have a text layer are rendered to images and degraded
  the way scans are (slight skew, blur, noise, JPEG artefacts). The text layer is the exact ground
  truth. The page choice and the degradation are seeded, so the set is fully defined by its manifest.
* **B, real image-only pages.** Pages that have no text layer, transcribed by hand. The transcriptions
  live in ``data/ocr_gt/`` (git-ignored: they reproduce document text). Each transcription notes who
  made it and whether a person has verified it.

Run locally (needs the raw files, Tesseract and the ``ocr`` extra)::

    uv run --extra ocr python -m plumbline.docs.ocr_eval build   # writes evals/ocr/manifest.json
    uv run --extra ocr python -m plumbline.docs.ocr_eval run     # writes evals/ocr/results.json
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import random
import re
import time
import unicodedata
from dataclasses import asdict, dataclass
from pathlib import Path

import pypdfium2 as pdfium
from PIL import Image, ImageChops, ImageFilter
from rapidfuzz.distance import Levenshtein

from plumbline.docs.ocr import OcrEngine
from plumbline.docs.pdf import MIN_TEXT_CHARS, render, text_layer

EVAL_DIR = Path("evals/ocr")
GT_DIR = Path("data/ocr_gt")
SECTION_ID = re.compile(r"\b\d{2} \d{2} \d{2}(?:\.\d{2})?\b|\b\d{6}\b")
SHEET_ID = re.compile(r"\b[A-Z]{1,3}[-.]?\d{1,3}\.\d{1,2}\b|\b[A-Z]{1,2}-\d{3}\b")


# Metrics ---------------------------------------------------------------------------------------------
def normalize(text: str) -> str:
    """Compare text, not layout: NFKC, unified quotes and dashes, collapsed whitespace."""
    text = unicodedata.normalize("NFKC", text)
    text = text.translate(str.maketrans({"\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"'}))
    text = re.sub(r"[\u2010-\u2015]", "-", text)
    return re.sub(r"\s+", " ", text).strip()


def cer(reference: str, hypothesis: str) -> float:
    ref, hyp = normalize(reference), normalize(hypothesis)
    return Levenshtein.distance(ref, hyp) / max(1, len(ref))


def word_f1(reference: str, hypothesis: str) -> float:
    """Order-free word overlap. Reading order differs between a text layer and OCR on multi-column pages,
    which inflates CER without any character being misread; word F1 is blind to order."""
    ref = normalize(reference).lower().split()
    hyp = normalize(hypothesis).lower().split()
    if not ref and not hyp:
        return 1.0
    pool: dict[str, int] = {}
    for w in ref:
        pool[w] = pool.get(w, 0) + 1
    hits = 0
    for w in hyp:
        if pool.get(w, 0) > 0:
            pool[w] -= 1
            hits += 1
    precision = hits / max(1, len(hyp))
    recall = hits / max(1, len(ref))
    return 0.0 if hits == 0 else 2 * precision * recall / (precision + recall)


def identifier_recall(reference: str, hypothesis: str) -> tuple[int, int]:
    """How many section numbers and sheet IDs in the reference appear verbatim in the OCR output."""
    ref_ids = set(SECTION_ID.findall(reference)) | set(SHEET_ID.findall(reference))
    hyp = normalize(hypothesis)
    return sum(1 for i in ref_ids if i in hyp), len(ref_ids)


# Degradation -----------------------------------------------------------------------------------------
def degrade(image: Image.Image, seed: int) -> Image.Image:
    """Make a clean render look like an office scan: skew within 1.5 degrees, slight blur, sensor noise,
    and JPEG at quality 45."""
    rng = random.Random(seed)
    img = image.convert("L").rotate(rng.uniform(-1.5, 1.5), expand=True, fillcolor=255)
    img = img.filter(ImageFilter.GaussianBlur(radius=rng.uniform(0.4, 0.9)))
    # Seeded sensor noise, uniform in [-16, 16] (Pillow's effect_noise ignores any seed).
    raw = Image.frombytes("L", img.size, random.Random(seed + 2).randbytes(img.width * img.height))
    img = ImageChops.add(img, raw.point([v * 32 // 255 for v in range(256)]), scale=1.0, offset=-16)
    px = img.load()
    assert px is not None
    nrng = random.Random(seed + 1)
    for _ in range(img.width * img.height // 400):  # sparse salt-and-pepper specks
        x, y = nrng.randrange(img.width), nrng.randrange(img.height)
        px[x, y] = 0 if nrng.random() < 0.5 else 255
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=45)
    return Image.open(io.BytesIO(buf.getvalue())).convert("L")


# Sample ----------------------------------------------------------------------------------------------
@dataclass(frozen=True)
class EvalPage:
    set: str  # "A" degraded born-digital | "B" real image-only
    project_code: str
    file: str  # path under data/raw
    sha256: str  # of the source PDF
    page_no: int
    kind: str  # spec_book | drawing_set | addendum
    dpi: int
    seed: int | None = None


def _sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build_set_a(manifest_path: Path, raw_root: Path, n_spec: int = 20, n_drawing: int = 8, seed: int = 15):
    manifest = json.loads(manifest_path.read_text())
    rng = random.Random(seed)
    pages: list[EvalPage] = []
    from plumbline.data.fetch import local_path

    for kind, n, dpi in (("spec_book", n_spec, 300), ("drawing_set", n_drawing, 200)):
        files = [e for e in manifest["files"] if e["kind"] == kind]
        per_file = max(1, n // len(files))
        for entry in files:
            path = local_path(manifest, entry, raw_root)
            pdf = pdfium.PdfDocument(str(path))
            eligible = [i for i in range(len(pdf)) if len(text_layer(pdf[i]).strip()) >= 400]
            pdf.close()
            for i in sorted(rng.sample(eligible, min(per_file, len(eligible)))):
                pages.append(
                    EvalPage(
                        "A",
                        entry["project_code"],
                        str(path),
                        entry["sha256"],
                        i + 1,
                        kind,
                        dpi,
                        rng.randrange(1 << 30),
                    )
                )
    return pages


def load_set_b(raw_root: Path) -> list[EvalPage]:
    """Set B pages are the ones with a transcription file: data/ocr_gt/<project>__p<page>.json."""
    pages = []
    for gt in sorted(GT_DIR.glob("*.json")):
        meta = json.loads(gt.read_text())
        path = raw_root / meta["file"]
        pages.append(
            EvalPage("B", meta["project_code"], str(path), _sha(path), meta["page_no"], meta["kind"], 300)
        )
    return pages


# Run -------------------------------------------------------------------------------------------------
def page_image_and_truth(page: EvalPage) -> tuple[Image.Image, str]:
    pdf = pdfium.PdfDocument(page.file)
    try:
        pg = pdf[page.page_no - 1]
        image = render(pg, dpi=page.dpi)
        if page.set == "A":
            truth = text_layer(pg)
            assert len(truth.strip()) >= MIN_TEXT_CHARS
            return degrade(image, page.seed or 0), truth
    finally:
        pdf.close()
    gt = json.loads((GT_DIR / f"{page.project_code}__p{page.page_no}.json").read_text())
    return image, gt["text"]


def evaluate(pages: list[EvalPage], engines: list[OcrEngine]) -> list[dict]:
    rows = []
    for page in pages:
        image, truth = page_image_and_truth(page)
        for engine in engines:
            start = time.perf_counter()
            result = engine.ocr(image)
            seconds = time.perf_counter() - start
            found, total = identifier_recall(truth, result.text)
            rows.append(
                {
                    **asdict(page),
                    "engine": engine.name,
                    "cer": round(cer(truth, result.text), 4),
                    "word_f1": round(word_f1(truth, result.text), 4),
                    "ids_found": found,
                    "ids_total": total,
                    "seconds": round(seconds, 2),
                    "confidence": result.confidence,
                }
            )
    return rows


def summarize(rows: list[dict]) -> list[dict]:
    out = []
    keys = sorted(
        {(r["set"], r["kind"], r["engine"]) for r in rows} | {(r["set"], "all", r["engine"]) for r in rows}
    )
    for set_, kind, engine in keys:
        sel = [r for r in rows if r["set"] == set_ and r["engine"] == engine and kind in ("all", r["kind"])]
        if not sel:
            continue
        found = sum(r["ids_found"] for r in sel)
        total = sum(r["ids_total"] for r in sel)
        out.append(
            {
                "set": set_,
                "kind": kind,
                "engine": engine,
                "pages": len(sel),
                "cer_mean": round(sum(r["cer"] for r in sel) / len(sel), 4),
                "word_f1_mean": round(sum(r["word_f1"] for r in sel) / len(sel), 4),
                "identifier_recall": round(found / total, 4) if total else None,
                "identifiers": total,
                "seconds_per_page": round(sum(r["seconds"] for r in sel) / len(sel), 2),
            }
        )
    return out


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("command", choices=["build", "run"])
    parser.add_argument("--manifest", type=Path, default=Path("data/manifests/wa_state_parks.json"))
    parser.add_argument("--raw-root", type=Path, default=Path("data/raw"))
    args = parser.parse_args()
    EVAL_DIR.mkdir(parents=True, exist_ok=True)
    manifest_out = EVAL_DIR / "manifest.json"
    if args.command == "build":
        pages = build_set_a(args.manifest, args.raw_root) + load_set_b(args.raw_root)
        manifest_out.write_text(json.dumps([asdict(p) for p in pages], indent=2) + "\n")
        print(f"wrote {len(pages)} pages to {manifest_out}")
        return
    from plumbline.docs.ocr import DoctrEngine, TesseractEngine

    pages = [EvalPage(**p) for p in json.loads(manifest_out.read_text())]
    rows = evaluate(pages, [TesseractEngine(), DoctrEngine()])
    result = {"summary": summarize(rows), "pages": rows}
    (EVAL_DIR / "results.json").write_text(json.dumps(result, indent=2) + "\n")
    for s in result["summary"]:
        print(s)


if __name__ == "__main__":
    main()
