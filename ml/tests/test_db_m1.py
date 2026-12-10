"""M1 schema rules, run against a real Postgres (skipped without PLUMBLINE_TEST_DATABASE_URL)."""

from pathlib import Path

import psycopg
import pypdfium2 as pdfium
import pytest

from plumbline.data.ingest import DocumentStats, insert_questions, replace_document, upsert_project
from plumbline.docs.pdf import PageText

ADDENDUM = """ADDENDUM NO. 1
DATE: March 3, 2026
Questions and Answers:
Q1: Is the pre-bid site walk mandatory?
A1: No.
Q2: Which concrete mix governs the footings?
A2: Use the mix in Section 03 30 00.
Attachments: none
"""


@pytest.fixture
def pdf(tmp_path: Path) -> Path:
    doc = pdfium.PdfDocument.new()
    doc.new_page(612, 792)
    path = tmp_path / "addendum1.pdf"
    doc.save(str(path))
    return path


def ingest_once(db: psycopg.Connection, project_id: str, pdf: Path) -> int:
    entry = {"kind": "addendum", "sha256": "ab" * 32, "url": "https://example.org/a1.pdf", "addendum_no": 1}
    document_id = replace_document(db, project_id, None, entry, pdf)  # type: ignore[arg-type]
    stats = DocumentStats()
    insert_questions(db, project_id, document_id, entry, [PageText(1, ADDENDUM, "text_layer")], stats)
    return stats.questions


def test_reingesting_an_addendum_replaces_its_questions(db: psycopg.Connection, pdf: Path):
    project_id = upsert_project(db, "TEST-1", "Test project", "Test owner")
    assert ingest_once(db, project_id, pdf) == 2
    assert ingest_once(db, project_id, pdf) == 2  # used to fail on unique (project_id, phase, number)
    rows: list[dict] = db.execute(  # type: ignore[assignment]  # dict_row connection
        "select number, closed_at::date as d from rfis order by number"
    ).fetchall()
    assert [r["number"] for r in rows] == ["A1-Q1", "A1-Q2"]
    assert str(rows[0]["d"]) == "2026-03-03"


def test_synthetic_rows_must_name_their_generator(db: psycopg.Connection):
    db.execute("insert into projects (name, is_synthetic) values ('SYNTHETIC twin of T', true)")
    pid = db.execute("select id from projects").fetchone()["id"]  # type: ignore[index]
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute(
            """insert into rfis (project_id, phase, number, question, status, is_synthetic)
               values (%s, 'construction', 'S-1', 'q', 'open', true)""",
            (pid,),
        )


def test_ocr_pages_name_their_engine_and_other_pages_do_not(db: psycopg.Connection, pdf: Path):
    project_id = upsert_project(db, "TEST-2", "Test project", "Test owner")
    entry = {"kind": "spec_book", "sha256": "cd" * 32, "url": "https://example.org/s.pdf"}
    document_id = replace_document(db, project_id, None, entry, pdf)  # type: ignore[arg-type]
    insert = "insert into pages (document_id, page_no, method, ocr_engine) values (%s, %s, %s, %s)"
    db.execute(insert, (document_id, 1, "ocr", "tesseract-5.5.5"))
    for page_no, method, engine in [(2, "ocr", None), (3, "text_layer", "tesseract-5.5.5")]:
        with pytest.raises(psycopg.errors.CheckViolation):
            db.execute(insert, (document_id, page_no, method, engine))


def test_closed_before_opened_is_rejected(db: psycopg.Connection):
    project_id = upsert_project(db, "TEST-3", "Test project", "Test owner")
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute(
            """insert into rfis (project_id, phase, number, question, status, opened_at, closed_at)
               values (%s, 'construction', 'R-1', 'q', 'closed', '2026-03-05', '2026-03-01')""",
            (project_id,),
        )


def test_document_titles_lose_html_entities_from_file_names(db: psycopg.Connection, tmp_path: Path):
    path = tmp_path / "Anderson Lake New Day Use &amp; Trail.pdf"
    doc = pdfium.PdfDocument.new()
    doc.new_page(612, 792)
    doc.save(str(path))
    project_id = upsert_project(db, "TEST-4", "Test project", "Test owner")
    entry = {"kind": "spec_book", "sha256": "12" * 32, "url": "https://example.org/s.pdf"}
    replace_document(db, project_id, None, entry, path)  # type: ignore[arg-type]
    row = db.execute("select title from documents").fetchone()
    assert row["title"] == "Anderson Lake New Day Use & Trail"  # type: ignore[index]
