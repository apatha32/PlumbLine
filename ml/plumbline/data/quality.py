"""M1 data-quality report: what went in, what came out, and what is wrong with it, real and synthetic apart.

Real numbers come from the database (and from re-running the same parsers over the stored page text,
for things the database doesn't keep, such as contents-page entries that never appear in the book).
Synthetic numbers come from the generator's round trip (data/synthetic/round_trip.json).

    python -m plumbline.data.quality            # writes docs/data_quality/M1.md and two DB rows
"""

from __future__ import annotations

import argparse
import json
from collections import Counter, defaultdict
from pathlib import Path

import psycopg
from psycopg.types.json import Jsonb

from plumbline.data.clean import addendum_date, fingerprint
from plumbline.docs.specs import TOC_LINE, is_toc_page, normalize_number, table_of_contents

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "docs" / "data_quality" / "M1.md"
ROUND_TRIP = ROOT / "data" / "synthetic" / "round_trip.json"
MIN_DUP_CHARS = 300  # shorter pages (cover sheets, "intentionally blank") repeat by design
OVERLAP_TARGET = 50  # Decision D4
RETRIEVAL_TARGET = 100  # M2 exit: labelled retrieval questions


def _code(name: str) -> str:
    return name.split(" ", 1)[0]


def toc_pages(pages: list[tuple[int, str]], max_pages: int = 40) -> dict[str, int]:
    """Section number -> the contents page that lists it (first listing wins)."""
    where: dict[str, int] = {}
    for page_no, text in pages[:max_pages]:
        if not is_toc_page(text):
            continue
        for line in text.replace("\r", "\n").split("\n"):
            if (m := TOC_LINE.match(line)) and (number := normalize_number(m.group("num"))):
                where.setdefault(number, page_no)
    return where


def issue(kind: str, project: str, document: str, page: str | int | None, detail: str) -> dict:
    """One problem found in a real document (or in our reading of it), for the public issue list."""
    return {"type": kind, "project": project, "document": document, "page": page, "detail": detail}


def _q(conn: psycopg.Connection, sql: str, *args) -> list[dict]:
    return conn.execute(sql, args).fetchall()  # type: ignore[return-value]  # dict_row connection


# Real ---------------------------------------------------------------------------------------------------
def real_report(conn: psycopg.Connection) -> dict:
    projects = {
        r["id"]: _code(r["name"]) for r in _q(conn, "select id, name from projects where not is_synthetic")
    }
    per: dict[str, dict] = {code: {} for code in sorted(projects.values())}
    issues: list[dict] = []

    for r in _q(
        conn,
        """select d.project_id, d.kind, count(*) as docs, sum(d.page_count) as pages
             from documents d where not d.is_synthetic group by 1, 2""",
    ):
        per[projects[r["project_id"]]].setdefault("documents", {})[r["kind"]] = {
            "files": r["docs"],
            "pages": int(r["pages"] or 0),
        }

    # Text source
    for r in _q(
        conn,
        """select d.project_id, p.method, count(*) as n, sum(p.garbled_text_layer::int) as garbled,
                  avg(p.ocr_confidence) as conf, min(p.ocr_confidence) as conf_min,
                  sum(p.pii_redactions) as pii, sum((p.pii_redactions > 0)::int) as pii_pages
             from pages p join documents d on d.id = p.document_id
            where not d.is_synthetic group by 1, 2""",
    ):
        t = per[projects[r["project_id"]]].setdefault(
            "text", {"methods": {}, "garbled_text_layer": 0, "pii_redactions": 0, "pages_with_pii": 0}
        )
        t["methods"][r["method"]] = r["n"]
        t["garbled_text_layer"] += int(r["garbled"] or 0)
        t["pii_redactions"] += int(r["pii"] or 0)
        t["pages_with_pii"] += int(r["pii_pages"] or 0)
        if r["method"] == "ocr":
            t["ocr_confidence_mean"] = round(float(r["conf"]), 3) if r["conf"] is not None else None
            t["ocr_confidence_min"] = round(float(r["conf_min"]), 3) if r["conf_min"] is not None else None

    # Spec segmentation against each book's own contents pages
    for doc in _q(
        conn,
        """select id, project_id, title from documents
            where kind = 'spec_book' and not is_synthetic order by title""",
    ):
        pages = [
            (r["page_no"], r["text"])
            for r in _q(
                conn, "select page_no, text from pages where document_id = %s order by page_no", doc["id"]
            )
        ]
        toc = table_of_contents(pages)
        listed_on = toc_pages(pages)
        code = projects[doc["project_id"]]
        sections = _q(
            conn,
            """select csi_number, title, page_start, page_end, in_toc, toc_pages, issues
                 from spec_sections where document_id = %s order by page_start""",
            doc["id"],
        )
        found = {s["csi_number"] for s in sections}
        s = per[projects[doc["project_id"]]].setdefault("spec", Counter())
        s["sections_found"] += len(sections)
        s["contents_entries"] += len(toc)
        s["contents_entries_found"] += len(set(toc) & found)
        s["page_counts_compared"] += sum(1 for x in sections if x["toc_pages"] is not None)
        s["page_counts_agree"] += sum(
            1
            for x in sections
            if x["toc_pages"] is not None and x["toc_pages"] == x["page_end"] - x["page_start"] + 1
        )
        detail = per[projects[doc["project_id"]]].setdefault(
            "spec_issues", {"not_in_contents": [], "missing_from_book": [], "section_issues": []}
        )
        if toc:
            detail["not_in_contents"] += [x["csi_number"] for x in sections if x["csi_number"] not in toc]
            detail["missing_from_book"] += sorted(set(toc) - found)
        detail["section_issues"] += [
            {"section": x["csi_number"], "issue": issue} for x in sections for issue in x["issues"]
        ]
        if not toc:
            detail["note"] = "no contents page found; sections come from page headers only"
            issues.append(issue("No contents page", code, doc["title"], None, detail["note"]))
        for number in sorted(set(toc) - found):
            title = toc[number].title
            issues.append(
                issue(
                    "Listed in contents, missing from book",
                    code,
                    doc["title"],
                    listed_on.get(number),
                    f"{number} {title}".strip(),
                )
            )
        for x in sections:
            if toc and x["csi_number"] not in toc:
                issues.append(
                    issue(
                        "In book, not in contents",
                        code,
                        doc["title"],
                        x["page_start"],
                        f"{x['csi_number']} {x['title'] or ''}".strip(),
                    )
                )
            for text in x["issues"]:
                pages_ = (
                    f"{x['page_start']}-{x['page_end']}"
                    if x["page_end"] > x["page_start"]
                    else x["page_start"]
                )
                issues.append(
                    issue(
                        "Header disagrees with heading",
                        code,
                        doc["title"],
                        pages_,
                        f"{x['csi_number']}: {text}",
                    )
                )

    # Drawing sheets
    for r in _q(
        conn,
        """select s.project_id, s.method, count(*) as n, sum((s.discipline is null)::int) as no_disc
             from sheets s join documents d on d.id = s.document_id where not d.is_synthetic group by 1, 2""",
    ):
        sh = per[projects[r["project_id"]]].setdefault("sheets", {"methods": {}, "no_discipline": 0})
        sh["methods"][r["method"]] = r["n"]
        sh["no_discipline"] += int(r["no_disc"] or 0)

    # Addenda: questions and their dates
    for doc in _q(
        conn,
        """select d.id, d.project_id, d.addendum_no, d.title,
                  (select text from pages p where p.document_id = d.id and p.page_no = 1) as first_page,
                  (select count(*) from rfis r where r.source_document_id = d.id) as questions
             from documents d where d.kind = 'addendum' and not d.is_synthetic order by d.title""",
    ):
        a = per[projects[doc["project_id"]]].setdefault(
            "addenda", {"files": 0, "with_questions": 0, "questions": 0, "dates": []}
        )
        a["files"] += 1
        a["questions"] += doc["questions"]
        a["with_questions"] += doc["questions"] > 0
        issued = addendum_date(doc["first_page"] or "")
        if issued.note:
            issues.append(
                issue("Addendum date repaired", projects[doc["project_id"]], doc["title"], 1, issued.note)
            )
        a["dates"].append(
            {
                "addendum": doc["addendum_no"],
                "date": issued.value.isoformat() if issued.value else None,
                "repair": issued.note,
            }
        )

    # References in bid questions
    for r in _q(
        conn,
        """select r.project_id, r.number, r.source_page, d.title, f.ref_text, f.resolved
             from rfi_references f join rfis r on r.id = f.rfi_id
             left join documents d on d.id = r.source_document_id
            where not r.is_synthetic order by d.title, r.number""",
    ):
        ref = per[projects[r["project_id"]]].setdefault(
            "references", {"total": 0, "resolved": 0, "unresolved": []}
        )
        ref["total"] += 1
        if r["resolved"]:
            ref["resolved"] += 1
        else:
            ref["unresolved"].append(r["ref_text"])
            issues.append(
                issue(
                    "Reference to a section or sheet not in the documents",
                    projects[r["project_id"]],
                    r["title"] or "",
                    r["source_page"],
                    f"{r['number']} cites {r['ref_text']}, which is not in this project's documents",
                )
            )

    # Identical page text in more than one document (attached spec sections, re-issued sheets)
    groups: dict[str, set[tuple[str, str, str]]] = defaultdict(set)
    for r in _q(
        conn,
        """select d.project_id, d.title, d.kind, p.text from pages p join documents d on d.id = p.document_id
            where not d.is_synthetic and length(p.text) >= %s""",
        MIN_DUP_CHARS,
    ):
        groups[fingerprint(r["text"])].add((projects[r["project_id"]], r["title"], r["kind"]))
    cross = [docs for docs in groups.values() if len({t for _, t, _ in docs}) > 1]
    duplicates = {
        "page_texts_in_more_than_one_document": len(cross),
        "across_projects": sum(1 for docs in cross if len({p for p, _, _ in docs}) > 1),
        "only_in_spec_books": sum(1 for docs in cross if {k for _, _, k in docs} == {"spec_book"}),
        "addendum_and_spec_book": sum(
            1 for docs in cross if {"addendum", "spec_book"} <= {k for _, _, k in docs}
        ),
    }

    totals = Counter()
    for p in per.values():
        for k, v in p.get("text", {}).get("methods", {}).items():
            totals[f"pages_{k}"] += v
        totals["questions"] += p.get("addenda", {}).get("questions", 0)
        totals["pii_redactions"] += p.get("text", {}).get("pii_redactions", 0)
        totals["sections"] += p.get("spec", {}).get("sections_found", 0)
        totals["references"] += p.get("references", {}).get("total", 0)
        totals["references_resolved"] += p.get("references", {}).get("resolved", 0)
    for p in per.values():
        if "spec" in p:
            p["spec"] = dict(p["spec"])
    return {"projects": per, "totals": dict(totals), "duplicates": duplicates, "issues": issues}


# Synthetic ---------------------------------------------------------------------------------------------
def synthetic_report(conn: psycopg.Connection, round_trip: dict | None) -> dict:
    rows = _q(
        conn,
        """select p.name, count(r.id) as rfis, sum((r.id is not null and r.closed_at is null)::int) as open,
                  min(r.generator_version) as gv, count(distinct r.generator_version) as gvs
             from projects p left join rfis r on r.project_id = p.id
            where p.is_synthetic group by p.name order by p.name""",
    )
    db = {
        r["name"]: {"rfis": r["rfis"], "open": int(r["open"] or 0), "generator_version": r["gv"]}
        for r in rows
    }
    return {"in_database": db, "round_trip": round_trip}


# Markdown ----------------------------------------------------------------------------------------------
def _row(*cells: object) -> str:
    return "| " + " | ".join(str(c) for c in cells) + " |"


def _header(*cells: str) -> list[str]:
    return [_row(*cells), _row(*["---"] * len(cells))]


def _pct(a: int, b: int) -> str:
    return f"{a}/{b} ({100 * a / b:.0f}%)" if b else "n/a"


def render(real: dict, synth: dict, generated: str) -> str:
    P = real["projects"]
    t = real["totals"]
    pages = sum(v for k, v in t.items() if k.startswith("pages_"))
    L: list[str] = []
    w = L.append
    w("# M1 data-quality report")
    w("")
    w(f"Generated {generated} by `python -m plumbline.data.quality` from the dev database. Real and")
    w("synthetic data are reported separately ([ADR-020](../../DECISIONS.md)). **No number in the")
    w("synthetic section is a result about real RFIs**: it checks that the pipeline recovers what the")
    w("generator planted.")
    w("")
    w("## Real data: four WA State Parks bid packages")
    w("")
    w("Sources and terms: [DATA_SOURCES.md](../../DATA_SOURCES.md).")
    w("")
    w("### Summary")
    w("")
    w("| | Count |")
    w("|---|---|")
    w(f"| Pages ingested | {pages} |")
    w(f"| from the PDF text layer | {t.get('pages_text_layer', 0)} |")
    w(f"| by OCR (no text layer, or a junk one) | {t.get('pages_ocr', 0)} |")
    w(f"| blank | {t.get('pages_blank', 0)} |")
    w(f"| Phone numbers and emails redacted | {t.get('pii_redactions', 0)} |")
    w(f"| Spec sections segmented | {t.get('sections', 0)} |")
    w(f"| Bid questions with answers | {t.get('questions', 0)} |")
    w(
        f"| References in those questions resolved to a section or sheet | "
        f"{_pct(t.get('references_resolved', 0), t.get('references', 0))} |"
    )
    w("")
    w("### Text source, by project")
    w("")
    L.extend(
        _header(
            "Project",
            "Text layer",
            "OCR",
            "Blank",
            "Junk text layer, re-OCR'd",
            "OCR confidence (mean / min)",
            "Redactions (pages)",
        )
    )
    for code, p in P.items():
        tx = p.get("text", {})
        m = tx.get("methods", {})
        conf = (
            f"{tx['ocr_confidence_mean']} / {tx['ocr_confidence_min']}"
            if tx.get("ocr_confidence_mean")
            else "n/a"
        )
        redactions = f"{tx.get('pii_redactions', 0)} ({tx.get('pages_with_pii', 0)})"
        w(
            _row(
                code,
                m.get("text_layer", 0),
                m.get("ocr", 0),
                m.get("blank", 0),
                tx.get("garbled_text_layer", 0),
                conf,
                redactions,
            )
        )
    w("")
    w("### Spec segmentation, checked against each book's own contents pages")
    w("")
    L.extend(
        _header(
            "Project",
            "Sections found",
            "Contents entries found in the book",
            "Page counts that match the contents",
        )
    )
    for code, p in P.items():
        s = p.get("spec")
        if not s:
            continue
        if s["contents_entries"]:
            found = _pct(s["contents_entries_found"], s["contents_entries"])
            w(_row(code, s["sections_found"], found, _pct(s["page_counts_agree"], s["page_counts_compared"])))
        else:
            w(f"| {code} | {s['sections_found']} | no contents page | n/a |")
    w("")
    w("Issues found (in the documents themselves, or in our segmentation):")
    w("")
    for code, p in P.items():
        d = p.get("spec_issues")
        if not d:
            continue
        bits = []
        if d["missing_from_book"]:
            bits.append(f"listed in the contents but not in the book: {', '.join(d['missing_from_book'])}")
        if d["not_in_contents"]:
            bits.append(f"in the book but not in the contents: {', '.join(d['not_in_contents'])}")
        for i in d["section_issues"]:
            bits.append(f"{i['section']}: {i['issue']}")
        if d.get("note"):
            bits.append(d["note"])
        if bits:
            w(f"- **{code}**")
            for b in bits:
                w(f"  - {b}")
    w("")
    w("### Drawing sheets")
    w("")
    L.extend(
        _header(
            "Project",
            "From the sheet index",
            "From the title-block prefix",
            "From a SHEET n label",
            "Unresolved",
            "No discipline",
        )
    )
    for code, p in P.items():
        sh = p.get("sheets")
        if not sh:
            continue
        m = sh["methods"]
        w(
            f"| {code} | {m.get('index', 0)} | {m.get('prefix', 0)} | {m.get('sheet_label', 0)} | "
            f"{m.get('unresolved', 0)} | {sh['no_discipline']} |"
        )
    w("")
    w("### Bid questions (addenda)")
    w("")
    w("| Project | Addenda | With Q&A | Questions | References resolved | Unresolved references |")
    w("|---|---|---|---|---|---|")
    for code, p in P.items():
        a = p.get("addenda")
        if not a:
            continue
        ref = p.get("references", {"total": 0, "resolved": 0, "unresolved": []})
        unresolved = ", ".join(sorted(set(ref["unresolved"]))) or "none"
        w(
            f"| {code} | {a['files']} | {a['with_questions']} | {a['questions']} | "
            f"{_pct(ref['resolved'], ref['total'])} | {unresolved} |"
        )
    w("")
    repairs = [
        (code, d) for code, p in P.items() for d in p.get("addenda", {}).get("dates", []) if d["repair"]
    ]
    if repairs:
        w("Addendum dates repaired:")
        w("")
        for code, d in repairs:
            w(f"- {code} addendum {d['addendum']}: {d['repair']} (used {d['date']})")
        w("")
    dup = real["duplicates"]
    w("### Duplicates")
    w("")
    w(f"{dup['page_texts_in_more_than_one_document']} page texts (of at least {MIN_DUP_CHARS} characters)")
    w(f"appear word for word in more than one document, {dup['across_projects']} of them in more than one")
    w("project:")
    w("")
    w(f"- {dup['only_in_spec_books']} appear only in spec books. These are the agency's standard")
    w("  front-end pages (instructions to bidders and the like), repeated in each project's book.")
    w(f"- {dup['addendum_and_spec_book']} appear in both an addendum and a spec book: pages the")
    w("  addendum re-issues.")
    w("")
    w("All copies are kept: each belongs to its own project and revision. Retrieval (M2) must answer from")
    w("the project's own copy and prefer the latest addendum, and must not count boilerplate twice.")
    w("")
    q = t.get("questions", 0)
    w("### Shortfalls")
    w("")
    w(f"- **{q} real bid questions.** The blind labelling overlap set wants {OVERLAP_TARGET} (D4), and M2's")
    w(f"  retrieval evaluation wants at least {RETRIEVAL_TARGET}. M2 starts by adding sources; until then")
    w(f"  the overlap set is all {q} ([ADR-028](../../DECISIONS.md)).")
    w("- **No real construction-phase RFI logs yet.** The records requests (D2) are outstanding. Survival")
    w("  and change-order models run on synthetic data until they arrive, labelled as such.")
    w("- **OCR ground truth for real scans is 4 pages, transcribed by Claude and not yet verified by a")
    w("  person** ([ADR-015](../../DECISIONS.md)).")
    w("")
    w("## Synthetic data: pipeline check only")
    w("")
    rt = synth.get("round_trip")
    if not rt:
        w("No round trip found. Run `python -m plumbline.data.synthetic` first.")
    else:
        w(f"Generator `{rt['generator_version']}`, seed {rt['seed']}, one log per real project, on that")
        w("project's own spec sections ([ADR-025](../../DECISIONS.md)). Each log is exported the way a")
        w("contractor's spreadsheet arrives (mixed date formats, free-text trades, pasted-twice rows), then")
        w("cleaned, and the cleaned rows are compared with the generator's truth.")
        w("")
        L.extend(
            _header(
                "Twin of",
                "RFIs",
                "Open at export (censored)",
                "Raw rows (before)",
                "Rows after cleaning",
                "Duplicates removed",
                "Dates repaired",
                "Trades filled from section",
            )
        )
        for code, m in rt["projects"].items():
            c, r = m["cleaning"], m["recovered"]
            repaired = sum((c.get("dates_repaired") or {}).values())
            w(
                _row(
                    code,
                    m["rfis_true"],
                    m["open_at_export"],
                    m["raw_rows"],
                    r["rows"],
                    c["duplicates_removed"],
                    repaired,
                    c["trades_filled_from_section"],
                )
            )
        w("")
        w("Recovered, compared with the generator's truth:")
        w("")
        L.extend(_header("Twin of", "Opened dates exact", "Closed dates exact", "Trades exact"))
        for code, m in rt["projects"].items():
            r, n = m["recovered"], m["rfis_true"]
            w(_row(code, _pct(r["opened_exact"], n), _pct(r["closed_exact"], n), _pct(r["trade_exact"], n)))
        w("")
        w("Exact recovery is expected here: the damage is generated by our own code, so the cleaner was")
        w("written knowing every kind of damage. Real logs will have damage we haven't seen.")
    w("")
    w("In the database:")
    w("")
    for name, d in synth["in_database"].items():
        if d["rfis"]:
            w(f"- {name}: {d['rfis']} RFIs, {d['open']} open, generator `{d['generator_version']}`")
        else:
            w(f"- {name}: no RFIs")
    w("")
    return "\n".join(L)


def main(argv: list[str] | None = None) -> None:
    from datetime import UTC, datetime

    from plumbline.db import connect

    ap = argparse.ArgumentParser(prog="python -m plumbline.data.quality")
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--round-trip", type=Path, default=ROUND_TRIP)
    ap.add_argument("--no-db-write", action="store_true")
    args = ap.parse_args(argv)
    round_trip = json.loads(args.round_trip.read_text()) if args.round_trip.exists() else None
    with connect() as conn:
        real = real_report(conn)
        synth = synthetic_report(conn, round_trip)
        generated = datetime.now(UTC).date().isoformat()
        markdown = render(real, synth, generated)
        if not args.no_db_write:
            for data_class, report in (("real", real), ("synthetic", synth)):
                conn.execute(
                    """insert into data_quality_reports (scope, data_class, report, markdown)
                       values (%s, %s, %s, %s)""",
                    ("wa-state-parks", data_class, Jsonb(report), markdown),
                )
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(markdown)
    # The same numbers as JSON, committed next to the markdown: the dashboard export reads this,
    # so CI can rebuild the public snapshots without the database or the raw PDFs.
    payload = {"scope": "wa-state-parks", "generated": generated, "real": real, "synthetic": synth}
    args.out.with_suffix(".json").write_text(
        json.dumps(payload, indent=2, sort_keys=True, default=str) + "\n"
    )
    print(f"wrote {args.out.relative_to(ROOT)} and {args.out.with_suffix('.json').name}")


if __name__ == "__main__":
    main()
