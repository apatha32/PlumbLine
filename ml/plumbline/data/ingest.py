"""Ingest a source manifest into Postgres: projects, documents, pages, spec sections, sheets, and the
bid-phase questions in addenda with their references (plan M1).

Idempotent per document: re-running replaces a document's derived rows (pages, sections, sheets,
questions) in one transaction, keyed by the file's SHA-256.

    uv run python -m plumbline.data.ingest data/manifests/wa_state_parks.json [--no-ocr]
"""

from __future__ import annotations

import argparse
import html
import json
from dataclasses import dataclass, field
from datetime import UTC, datetime, time
from pathlib import Path

import psycopg
import pypdfium2 as pdfium
from psycopg.types.json import Jsonb

from plumbline.data.addenda import BidQuestion, parse_addendum
from plumbline.data.clean import addendum_date, scrub_pii
from plumbline.data.fetch import RAW_ROOT, local_path
from plumbline.db import connect
from plumbline.docs.ocr import OcrEngine
from plumbline.docs.pdf import PageText, extract_pages
from plumbline.docs.sheets import identify_sheets
from plumbline.docs.specs import mark_pages, segment, table_of_contents
from plumbline.logging import configure_logging, get_logger

log = get_logger(__name__)

TERMS_SUMMARY = {
    "wa-state-parks": (
        "Public bid documents of a Washington state agency. Site privacy notice: visitors may read or "
        "download any information on the site; agency subject to the Public Records Act (RCW 42.56). No "
        "copyright or reuse terms published. Use: non-commercial research; raw files local only."
    )
}


@dataclass
class DocumentStats:
    pages: int = 0
    methods: dict[str, int] = field(default_factory=dict)
    pii_redactions: int = 0
    sections: int = 0
    sheets: int = 0
    questions: int = 0
    notes: list[str] = field(default_factory=list)


def upsert_source(conn: psycopg.Connection, manifest: dict) -> str:
    row = conn.execute("select id from sources where name = %s", (manifest["publisher"],)).fetchone()
    if row:
        return str(row["id"])  # type: ignore[index]
    row = conn.execute(
        """insert into sources (name, url, kind, terms_summary, terms_url, retrieved_at)
           values (%s, %s, 'public_bid_package', %s, %s, now()) returning id""",
        (
            manifest["publisher"],
            manifest["listing_url"],
            TERMS_SUMMARY.get(manifest["source"], "See DATA_SOURCES.md"),
            manifest["terms_url"],
        ),
    ).fetchone()
    return str(row["id"])  # type: ignore[index]


def upsert_project(conn: psycopg.Connection, code: str, name: str, owner: str) -> str:
    row = conn.execute(
        """insert into projects (name, owner_org, is_synthetic) values (%s, %s, false)
           on conflict (name) do update set owner_org = excluded.owner_org returning id""",
        (f"{code} {name}", owner),
    ).fetchone()
    return str(row["id"])  # type: ignore[index]


def replace_document(
    conn: psycopg.Connection, project_id: str, source_id: str, entry: dict, path: Path
) -> str:
    conn.execute("delete from documents where project_id = %s and sha256 = %s", (project_id, entry["sha256"]))
    row = conn.execute(
        """insert into documents (project_id, source_id, kind, title, storage_path, sha256, page_count,
                                  addendum_no, source_url, is_synthetic)
           values (%s, %s, %s, %s, %s, %s, %s, %s, %s, false) returning id""",
        (
            project_id,
            source_id,
            entry["kind"],
            html.unescape(path.stem),  # file names from the site carry HTML entities (&amp;)
            str(path),
            entry["sha256"],
            len(pdfium.PdfDocument(str(path))),
            entry.get("addendum_no"),
            entry["url"],
        ),
    ).fetchone()
    return str(row["id"])  # type: ignore[index]


def insert_pages(
    conn: psycopg.Connection, document_id: str, pages: list[PageText], stats: DocumentStats
) -> None:
    with conn.cursor() as cur:
        for page in pages:
            text, redactions = scrub_pii(page.text)
            stats.pii_redactions += redactions
            stats.methods[page.method] = stats.methods.get(page.method, 0) + 1
            cur.execute(
                """insert into pages (document_id, page_no, text, method, ocr_engine, ocr_confidence,
                                      garbled_text_layer, pii_redactions)
                   values (%s, %s, %s, %s, %s, %s, %s, %s)""",
                (
                    document_id,
                    page.page_no,
                    text.replace("\x00", ""),
                    page.method,
                    page.ocr_engine,
                    page.ocr_confidence,
                    page.garbled_text_layer,
                    redactions,
                ),
            )
    stats.pages = len(pages)


def insert_sections(
    conn: psycopg.Connection, project_id: str, document_id: str, pages: list[PageText], stats: DocumentStats
) -> None:
    texts = [(p.page_no, p.text) for p in pages]
    toc = table_of_contents(texts)
    for section in segment(mark_pages(texts), toc):
        entry = toc.get(section.csi_number)
        conn.execute(
            """insert into spec_sections (project_id, document_id, csi_number, division, title, page_start,
                                          page_end, marked_pages, in_toc, toc_pages, issues)
               values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
            (
                project_id,
                document_id,
                section.csi_number,
                section.division,
                section.title,
                section.page_start,
                section.page_end,
                section.marked_pages,
                (entry is not None) if toc else None,
                entry.pages if entry else None,
                Jsonb(list(section.issues)),
            ),
        )
        stats.sections += 1


def insert_sheets(
    conn: psycopg.Connection, project_id: str, document_id: str, path: Path, entry: dict, stats: DocumentStats
) -> None:
    for ref in identify_sheets(path, entry.get("sheet_prefixes")):
        conn.execute(
            """insert into sheets (project_id, document_id, page_no, sheet_number, discipline, method)
               values (%s, %s, %s, %s, %s, %s)""",
            (project_id, document_id, ref.page_no, ref.sheet_number, ref.discipline, ref.method),
        )
        stats.sheets += 1


def _resolve_refs(
    conn: psycopg.Connection, project_id: str, q: BidQuestion
) -> list[tuple[str | None, str | None, str]]:
    refs: list[tuple[str | None, str | None, str]] = []
    for number in q.spec_refs:
        row = conn.execute(
            """select id from spec_sections where project_id = %s and csi_number = %s
               order by page_start limit 1""",
            (project_id, number),
        ).fetchone()
        refs.append((str(row["id"]) if row else None, None, number))  # type: ignore[index]
    for sheet in q.sheet_refs:
        row = conn.execute(
            """select id from sheets where project_id = %s
                 and replace(replace(upper(sheet_number), '-', ''), ' ', '') = %s limit 1""",
            (project_id, sheet.upper()),
        ).fetchone()
        refs.append((None, str(row["id"]) if row else None, sheet))  # type: ignore[index]
    for n in q.sheet_number_refs:
        # "Sheet 51" counts drawing pages; it resolves to the drawing set's page of that number.
        row = conn.execute(
            """select s.id from sheets s join documents d on d.id = s.document_id
                where s.project_id = %s and d.kind = 'drawing_set' and s.page_no = %s limit 1""",
            (project_id, n),
        ).fetchone()
        refs.append((None, str(row["id"]) if row else None, f"Sheet {n}"))  # type: ignore[index]
    return refs


def insert_questions(
    conn: psycopg.Connection,
    project_id: str,
    document_id: str,
    entry: dict,
    pages: list[PageText],
    stats: DocumentStats,
) -> None:
    issued = addendum_date(pages[0].text if pages else "")
    if issued.note:
        stats.notes.append(f"addendum date: {issued.note}")
    closed_at = datetime.combine(issued.value, time(12), tzinfo=UTC) if issued.value else None
    for q in parse_addendum([p.text for p in pages]):
        question, _ = scrub_pii(q.question)
        answer, _ = scrub_pii(q.answer)
        row = conn.execute(
            """insert into rfis (project_id, phase, number, question, answer, closed_at, status,
                                 is_synthetic, source_document_id, source_page)
               values (%s, 'bid', %s, %s, %s, %s, 'closed', false, %s, %s) returning id""",
            (
                project_id,
                f"A{entry.get('addendum_no', 0)}-Q{q.number}",
                question,
                answer,
                closed_at,
                document_id,
                q.page_no,
            ),
        ).fetchone()
        rfi_id = str(row["id"])  # type: ignore[index]
        for spec_id, sheet_id, text in _resolve_refs(conn, project_id, q):
            conn.execute(
                """insert into rfi_references (rfi_id, spec_section_id, sheet_id, ref_text)
                   values (%s, %s, %s, %s)""",
                (rfi_id, spec_id, sheet_id, text),
            )
        stats.questions += 1


# Drawings and spec books first, so addenda references can resolve against them.
ORDER = {"spec_book": 0, "drawing_set": 1, "addendum": 2, "bid_result": 3}


def ingest_manifest(
    conn: psycopg.Connection, manifest_path: Path, ocr: OcrEngine | None, raw_root: Path = RAW_ROOT
) -> dict[str, DocumentStats]:
    manifest = json.loads(manifest_path.read_text())
    results: dict[str, DocumentStats] = {}
    with conn.transaction():
        source_id = upsert_source(conn, manifest)
        projects = {
            code: upsert_project(conn, code, name, manifest["publisher"])
            for code, name in manifest["projects"].items()
        }
    for entry in sorted(manifest["files"], key=lambda e: (e["project_code"], ORDER.get(e["kind"], 9))):
        path = local_path(manifest, entry, raw_root)
        stats = DocumentStats()
        project_id = projects[entry["project_code"]]
        pages = list(extract_pages(path, ocr))
        with conn.transaction():
            document_id = replace_document(conn, project_id, source_id, entry, path)
            insert_pages(conn, document_id, pages, stats)
            if entry["kind"] == "spec_book":
                insert_sections(conn, project_id, document_id, pages, stats)
            elif entry["kind"] == "drawing_set":
                insert_sheets(conn, project_id, document_id, path, entry, stats)
            elif entry["kind"] == "addendum":
                insert_questions(conn, project_id, document_id, entry, pages, stats)
        results[str(path)] = stats
        log.info(
            "ingested", extra={"file": path.name, **{k: v for k, v in vars(stats).items() if k != "notes"}}
        )
    return results


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--no-ocr", action="store_true", help="leave image-only pages as ocr_pending")
    args = parser.parse_args()
    configure_logging("INFO")
    ocr: OcrEngine | None = None
    if not args.no_ocr:
        from plumbline.docs.ocr import TesseractEngine

        ocr = TesseractEngine()
    with connect() as conn:
        ingest_manifest(conn, args.manifest, ocr)


if __name__ == "__main__":
    main()
