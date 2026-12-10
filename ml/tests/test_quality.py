"""The data-quality report on a tiny database (skipped without PLUMBLINE_TEST_DATABASE_URL)."""

from pathlib import Path

import psycopg
import pypdfium2 as pdfium

from plumbline.data.ingest import (
    DocumentStats,
    insert_pages,
    insert_questions,
    replace_document,
    upsert_project,
)
from plumbline.data.quality import real_report, render, synthetic_report
from plumbline.docs.pdf import PageText

ADDENDUM = """ADDENDUM NO. 2
DATE: March 3, 2026
Questions and Answers:
Q1: Which concrete mix governs the footings? Call 360-902-8500.
A1: Use the mix in Section 03 30 00.
Attachments: none
"""


def test_report_counts_real_and_keeps_synthetic_apart(db: psycopg.Connection, tmp_path: Path):
    pdf = tmp_path / "a2.pdf"
    doc = pdfium.PdfDocument.new()
    doc.new_page(612, 792)
    doc.save(str(pdf))

    project_id = upsert_project(db, "TEST-9", "Test project", "Test owner")
    entry = {"kind": "addendum", "sha256": "ef" * 32, "url": "https://example.org/a2.pdf", "addendum_no": 2}
    document_id = replace_document(db, project_id, None, entry, pdf)  # type: ignore[arg-type]
    stats = DocumentStats()
    pages = [PageText(1, ADDENDUM, "text_layer")]
    insert_pages(db, document_id, pages, stats)
    insert_questions(db, project_id, document_id, entry, pages, stats)

    db.execute("insert into projects (name, is_synthetic) values ('SYNTHETIC twin of TEST-9 x', true)")

    real = real_report(db)
    p = real["projects"]["TEST-9"]
    assert list(real["projects"]) == ["TEST-9"]  # the synthetic twin is not in the real section
    assert p["text"]["methods"] == {"text_layer": 1}
    assert p["text"]["pii_redactions"] == 1
    assert p["addenda"]["questions"] == 1
    assert p["addenda"]["dates"] == [{"addendum": 2, "date": "2026-03-03", "repair": None}]
    assert p["references"]["total"] == 1 and p["references"]["resolved"] == 0  # no spec book loaded
    assert real["totals"]["questions"] == 1

    synth = synthetic_report(db, None)
    assert list(synth["in_database"]) == ["SYNTHETIC twin of TEST-9 x"]

    md = render(real, synth, "2026-12-11")
    assert "## Real data" in md and "## Synthetic data: pipeline check only" in md
    assert "No round trip found" in md
    assert "| TEST-9 | 1 | 1 | 1 | 0/1 (0%) | 03 30 00 |" in md
