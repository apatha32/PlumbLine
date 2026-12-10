"""Write the public JSON snapshots the site's Build Dashboard and launch page read (ADR-030).

    uv run python -m plumbline.report export           # writes site/public/data/*.json
    uv run python -m plumbline.report export --check   # CI: fail if the committed snapshots are stale

Inputs are committed files only (no database, no raw PDFs), so CI can rebuild every snapshot and
compare. Each snapshot records when it was generated and the commit it was built from: the commit
checked out when the export ran (normally the parent of the commit that adds the snapshot).

"Stale" means the inputs in the repo no longer produce the committed snapshot. The check rebuilds
with the recorded commit and timestamp, so only real content changes fail it.

Public-safety rules (ADR-030): counts, section numbers, short titles, document names and commit
subjects only. No document text, no personal data (the output is scanned and the export fails if a
phone number or email appears), no LLM spend.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from plumbline.data.clean import EMAIL, PHONE

ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = ROOT / "site" / "public" / "data"
SCHEMA_VERSION = 1
REPO_URL = "https://github.com/apatha32/PlumbLine"

QUALITY = ROOT / "docs" / "data_quality" / "M1.json"
MANIFEST = ROOT / "data" / "manifests" / "wa_state_parks.json"
MILESTONES = ROOT / "docs" / "milestones.json"
METRICS = ROOT / "evals" / "metrics.json"
REDACTION = ROOT / "evals" / "redaction" / "audit.json"
LABEL_STATUS = ROOT / "evals" / "labels" / "status.json"
AGREEMENT = ROOT / "evals" / "labels" / "agreement.json"
DECISIONS = ROOT / "DECISIONS.md"

OVERLAP_TARGET = 50  # Decision D4
RETRIEVAL_TARGET = 100  # M2 exit
LINK_TARGET = 300  # M4
OCR_PAGES_TARGET = 30  # ADR-015 / plan


class UnsafeSnapshot(Exception):
    pass


def _load(path: Path, default: Any = None) -> Any:
    if not path.exists():
        if default is not None:
            return default
        raise FileNotFoundError(f"{path.relative_to(ROOT)} is missing; it is an input to the export")
    return json.loads(path.read_text())


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()


# Milestones -------------------------------------------------------------------------------------------
def milestones() -> dict:
    items = _load(MILESTONES)["milestones"]
    current = next((m["id"] for m in items if m["status"] != "done"), None)
    return {"current": current, "milestones": items}


# Data pipeline ----------------------------------------------------------------------------------------
def data() -> dict:
    report = _load(QUALITY)
    manifest = _load(MANIFEST)
    real, synth = report["real"], report["synthetic"]
    files_per_project: dict[str, int] = {}
    for f in manifest["files"]:
        files_per_project[f["project_code"]] = files_per_project.get(f["project_code"], 0) + 1

    projects = []
    for code, p in sorted(real["projects"].items()):
        docs = p.get("documents", {})
        methods = p.get("text", {}).get("methods", {})
        spec = p.get("spec", {})
        sheets = p.get("sheets", {"methods": {}})
        refs = p.get("references", {"total": 0, "resolved": 0})
        projects.append(
            {
                "code": code,
                "name": manifest["projects"].get(code, code),
                "files": files_per_project.get(code, 0),
                "documents": {k: v["files"] for k, v in sorted(docs.items())},
                "pages": sum(v["pages"] for v in docs.values()),
                "methods": {k: methods.get(k, 0) for k in ("text_layer", "ocr", "blank")},
                "junk_text_layer": p.get("text", {}).get("garbled_text_layer", 0),
                "ocr_confidence_mean": p.get("text", {}).get("ocr_confidence_mean"),
                "pii_redactions": p.get("text", {}).get("pii_redactions", 0),
                "sections": spec.get("sections_found", 0),
                "contents": {
                    "has_contents_page": bool(spec.get("contents_entries")),
                    "entries": spec.get("contents_entries", 0),
                    "found": spec.get("contents_entries_found", 0),
                },
                "page_counts": {
                    "compared": spec.get("page_counts_compared", 0),
                    "agree": spec.get("page_counts_agree", 0),
                },
                "sheets": {
                    "pages": sum(sheets["methods"].values()),
                    "unresolved": sheets["methods"].get("unresolved", 0),
                },
                "questions": p.get("addenda", {}).get("questions", 0),
                "references": {"total": refs["total"], "resolved": refs["resolved"]},
            }
        )
    totals = real["totals"]
    redaction = _load(REDACTION)
    rt = synth.get("round_trip") or {"projects": {}}
    names = {code: manifest["projects"].get(code, code) for code in rt["projects"]}
    synthetic = {
        "generator_version": rt.get("generator_version"),
        "seed": rt.get("seed"),
        "projects": [
            {
                "twin_of": code,
                "name": names[code],
                "rfis": m["rfis_true"],
                "open_at_export": m["open_at_export"],
                "raw_rows": m["raw_rows"],
                "rows_after_cleaning": m["recovered"]["rows"],
                "duplicates_removed": m["cleaning"]["duplicates_removed"],
                "dates_repaired": sum((m["cleaning"].get("dates_repaired") or {}).values()),
                "trades_filled_from_section": m["cleaning"]["trades_filled_from_section"],
                "opened_exact": m["recovered"]["opened_exact"],
                "closed_exact": m["recovered"]["closed_exact"],
                "trade_exact": m["recovered"]["trade_exact"],
            }
            for code, m in sorted(rt["projects"].items())
        ],
    }
    issues = [{"id": i + 1, **x} for i, x in enumerate(real["issues"])]
    return {
        "report": {"generated": report["generated"], "href": f"{REPO_URL}/blob/main/docs/data_quality/M1.md"},
        "source": {"publisher": manifest["publisher"], "listing_url": manifest["listing_url"]},
        "real": {
            "projects": projects,
            "totals": {
                "files": len(manifest["files"]),
                "pages": sum(v for k, v in totals.items() if k.startswith("pages_")),
                "text_layer": totals.get("pages_text_layer", 0),
                "ocr": totals.get("pages_ocr", 0),
                "blank": totals.get("pages_blank", 0),
                "pii_redactions": totals.get("pii_redactions", 0),
                "sections": totals.get("sections", 0),
                "questions": totals.get("questions", 0),
                "references": totals.get("references", 0),
                "references_resolved": totals.get("references_resolved", 0),
                "issues": len(issues),
            },
            "redaction_audit": {
                k: redaction[k]
                for k in (
                    "old_pattern_matches",
                    "new_pattern_matches",
                    "dropped",
                    "dropped_by_kind",
                    "added",
                    "scope",
                    "review",
                )
            },
            "duplicates": real["duplicates"],
            "issues": issues,
        },
        "synthetic": synthetic,
    }


# Labelling --------------------------------------------------------------------------------------------
def labels(quality: dict) -> dict:
    status = _load(LABEL_STATUS, {"overlap_items": 0, "overlap_labelled": 0, "prelabels_sealed": False})
    agreement = _load(AGREEMENT) if AGREEMENT.exists() else None
    ocr = _load(ROOT / "evals" / "ocr" / "results.json")
    real_scans = max((s["pages"] for s in ocr["summary"] if s["set"] == "B"), default=0)
    available = quality["real"]["totals"]["questions"]
    return {
        "prelabels_sealed": status["prelabels_sealed"],
        "targets": [
            {
                "id": "overlap",
                "name": "Blind overlap set",
                "unit": "questions labelled",
                "done": status["overlap_labelled"],
                "target": status["overlap_items"] or available,
                "milestone": "M1",
                "note": f"Decision D4 asks for {OVERLAP_TARGET}; {available} real bid questions exist, "
                "so the overlap set is all of them.",
            },
            {
                "id": "retrieval",
                "name": "Labelled retrieval questions",
                "unit": "real questions",
                "done": status["overlap_labelled"],
                "target": RETRIEVAL_TARGET,
                "milestone": "M2",
                "note": f"{available} real questions exist today; "
                f"M2 adds sources to reach {RETRIEVAL_TARGET}.",
            },
            {
                "id": "links",
                "name": "RFI→activity links",
                "unit": "links",
                "done": 0,
                "target": LINK_TARGET,
                "milestone": "M4",
                "note": "Starts with the schedule layer.",
            },
            {
                "id": "ocr",
                "name": "Hand-transcribed OCR pages",
                "unit": "pages",
                "done": real_scans,
                "target": OCR_PAGES_TARGET,
                "milestone": "M1",
                "note": f"{real_scans} real scans, transcribed by Claude and not yet verified by a person. "
                "28 more pages are scored against their own text layer.",
            },
        ],
        "agreement": None
        if agreement is None
        else {k: agreement[k] for k in agreement if k != "disagreements"}
        | {"disagreements": len(agreement.get("disagreements", []))},
    }


# Evals ------------------------------------------------------------------------------------------------
def evals() -> dict:
    out = []
    for m in _load(METRICS)["metrics"]:
        item = {k: m.get(k) for k in ("id", "name", "compare", "target", "milestone")}
        item["results_href"] = f"{REPO_URL}/blob/main/{m['results']}" if m["results"] else None
        item["result"] = None
        if m["id"] == "ocr" and m["results"]:
            summary = _load(ROOT / m["results"])["summary"]
            item["result"] = {
                "kind": "comparison",
                "rows": [
                    {
                        "set": s["set"],
                        "pages": s["pages"],
                        "label": (
                            "Real scans"
                            if s["set"] == "B"
                            else f"{s['kind'].replace('_', ' ')}s, simulated scan damage"
                        ),
                        "engine": "Tesseract" if s["engine"].startswith("tesseract") else "docTR",
                        "cer": s["cer_mean"],
                        "word_f1": s["word_f1_mean"],
                        "ids_found": round(s["identifier_recall"] * s["identifiers"])
                        if s["identifier_recall"] is not None
                        else None,
                        "ids_total": s["identifiers"],
                        "seconds_per_page": s["seconds_per_page"],
                    }
                    for s in summary
                    if (s["set"] == "A" and s["kind"] != "all") or (s["set"] == "B" and s["kind"] == "all")
                ],
                "chosen": "Tesseract",
                "adr": "015",
            }
        out.append(item)
    return {"metrics": out}


# Decisions --------------------------------------------------------------------------------------------
ADR_HEAD = re.compile(r"^## ADR-(\d{3}): (.+)$", re.M)
INDEX_ROW = re.compile(r"^\| \[(\d{3})\]\(#([^)]+)\) \| (.+?) \| (\w+) \| (\w+) \|$", re.M)


def _blocks(lines: list[str]) -> list[dict]:
    """Markdown body -> paragraphs, lists (with nesting) and tables. Inline marks stay as text."""
    blocks: list[dict] = []
    para: list[str] = []

    def flush() -> None:
        if para:
            blocks.append({"type": "p", "text": " ".join(para)})
            para.clear()

    for line in lines:
        stripped = line.strip()
        if not stripped:
            flush()
            continue
        if stripped.startswith("|"):
            flush()
            cells = [c.strip() for c in stripped.strip("|").split("|")]
            if all(re.fullmatch(r":?-{3,}:?", c) for c in cells):
                continue
            if blocks and blocks[-1]["type"] == "table":
                blocks[-1]["rows"].append(cells)
            else:
                blocks.append({"type": "table", "header": cells, "rows": []})
            continue
        m = re.match(r"^(\s*)[-*] (.*)$", line)
        if m:
            flush()
            item = {"level": len(m.group(1)) // 2, "text": m.group(2).strip()}
            if blocks and blocks[-1]["type"] == "list":
                blocks[-1]["items"].append(item)
            else:
                blocks.append({"type": "list", "items": [item]})
            continue
        if line.startswith("  ") and blocks and blocks[-1]["type"] == "list" and not para:
            blocks[-1]["items"][-1]["text"] += " " + stripped  # wrapped list item
            continue
        para.append(stripped)
    flush()
    return blocks


def adrs() -> dict:
    text = DECISIONS.read_text()
    index = {
        m.group(1): {"anchor": m.group(2), "title": m.group(3), "status": m.group(4), "area": m.group(5)}
        for m in INDEX_ROW.finditer(text)
    }
    heads = list(ADR_HEAD.finditer(text))
    out = []
    for i, h in enumerate(heads):
        body = text[h.end() : heads[i + 1].start() if i + 1 < len(heads) else len(text)]
        body = re.sub(r"\n---\s*$", "", body.rstrip())
        date = re.search(r"\*\*Date:\*\* ([^*]+?)\s{2,}", body)
        status = re.search(r"\*\*Status:\*\* (.+)", body)
        area = re.search(r"\*\*Phase / Area:\*\* (.+)", body)
        sections = []
        for part in re.split(r"^### ", body, flags=re.M)[1:]:
            heading, _, rest = part.partition("\n")
            sections.append({"heading": heading.strip(), "blocks": _blocks(rest.split("\n"))})
        number = h.group(1)
        meta = index.get(number, {})
        out.append(
            {
                "number": number,
                "title": h.group(2).strip(),
                "anchor": meta.get("anchor", f"adr-{number}"),
                "date": date.group(1).strip() if date else None,
                "status": meta.get("status") or (status.group(1).split()[0] if status else None),
                "status_line": status.group(1).strip() if status else None,
                "area": meta.get("area") or (area.group(1).strip() if area else None),
                "phase_area": area.group(1).strip() if area else None,
                "sections": sections,
            }
        )
    out.sort(key=lambda a: a["number"])
    return {"source_href": f"{REPO_URL}/blob/main/DECISIONS.md", "adrs": out}


# Activity ---------------------------------------------------------------------------------------------
MILESTONE_PREFIX = re.compile(r"^(M\d)\b")
BEFORE_M0 = "Launch page & plan"


def activity(commit: str) -> dict:
    """Commits up to `commit`, oldest first: a commit named "M1: ..." starts M1, and commits without a
    milestone prefix belong to the milestone of the last one that had it."""
    log = git("log", "--reverse", "--date=short", "--format=%H%x1f%ad%x1f%s", commit)
    groups: list[dict] = []
    current = BEFORE_M0
    for line in log.splitlines():
        sha, day, subject = line.split("\x1f")
        if m := MILESTONE_PREFIX.match(subject):
            current = m.group(1)
        if not groups or groups[-1]["milestone"] != current:
            groups.append({"milestone": current, "commits": []})
        groups[-1]["commits"].append(
            {"sha": sha[:7], "date": day, "subject": subject, "href": f"{REPO_URL}/commit/{sha}"}
        )
    for g in groups:
        g["commits"].reverse()
    groups.reverse()
    return {"groups": groups}


# Assembly ---------------------------------------------------------------------------------------------
def build(commit: str, generated_at: str) -> dict[str, dict]:
    meta = {"schema_version": SCHEMA_VERSION, "generated_at": generated_at, "commit": commit}
    quality = data()
    ms = milestones()
    files = {
        "milestones.json": ms,
        "data.json": quality,
        "labels.json": labels(_load(QUALITY)),
        "evals.json": evals(),
        "adrs.json": adrs(),
        "activity.json": activity(commit),
    }
    t = quality["real"]["totals"]
    files["status.json"] = {
        "current_milestone": ms["current"],
        "current_title": next((m["title"] for m in ms["milestones"] if m["id"] == ms["current"]), None),
        "done": [m["id"] for m in ms["milestones"] if m["status"] == "done"],
        "headline": [
            {"label": "Pages ingested from public bid packages", "value": t["pages"]},
            {"label": "Spec sections segmented", "value": t["sections"]},
            {"label": "Real bidder questions with answers", "value": t["questions"]},
        ],
    }
    out = {name: {"meta": meta, **payload} for name, payload in files.items()}
    check_public_safety(out)
    return out


def check_public_safety(files: dict[str, dict]) -> None:
    for name, payload in files.items():
        text = json.dumps(payload, ensure_ascii=False)
        if (m := EMAIL.search(text)) or (m := PHONE.search(text)):
            raise UnsafeSnapshot(f"{name} contains something that looks like personal data: {m.group()!r}")
        # Spend *data* (a field carrying amounts), not prose: ADR-022 describes the budget guard by design.
        if re.search(r'"[a-z_]*(cost|spend)[a-z_]*"\s*:', text, re.I):
            raise UnsafeSnapshot(f"{name} carries an LLM spend field, which stays off the public site")


def serialize(payload: dict) -> str:
    return json.dumps(payload, indent=2, ensure_ascii=False) + "\n"


def write(files: dict[str, dict], out_dir: Path = OUT_DIR) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    for stale in out_dir.glob("*.json"):
        if stale.name not in files:
            stale.unlink()
    for name, payload in files.items():
        (out_dir / name).write_text(serialize(payload))


def check(out_dir: Path = OUT_DIR) -> list[str]:
    """Problems with the committed snapshots; empty when they match the repo."""
    status = out_dir / "status.json"
    if not status.exists():
        return ["no snapshots found; run `uv run python -m plumbline.report export`"]
    meta = json.loads(status.read_text())["meta"]
    problems: list[str] = []
    try:
        git("merge-base", "--is-ancestor", meta["commit"], "HEAD")
    except subprocess.CalledProcessError:
        problems.append(f"snapshot commit {meta['commit'][:7]} is not in this branch's history")
        return problems
    expected = build(meta["commit"], meta["generated_at"])
    present = {p.name for p in out_dir.glob("*.json")}
    for name in sorted(present - expected.keys()):
        problems.append(f"{name} is not produced by the export")
    for name, payload in expected.items():
        path = out_dir / name
        if not path.exists():
            problems.append(f"{name} is missing")
        elif path.read_text() != serialize(payload):
            problems.append(f"{name} is stale")
    return problems


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="python -m plumbline.report")
    ap.add_argument("command", choices=["export"])
    ap.add_argument("--check", action="store_true", help="fail if the committed snapshots are stale")
    args = ap.parse_args(argv)
    if args.check:
        problems = check()
        if problems:
            print("Dashboard snapshots are stale. Run `uv run python -m plumbline.report export` and commit:")
            for p in problems:
                print(f"  - {p}")
            sys.exit(1)
        print("dashboard snapshots match the repo")
        return
    commit = git("rev-parse", "HEAD")
    generated_at = datetime.now(UTC).replace(microsecond=0).isoformat()
    files = build(commit, generated_at)
    write(files)
    print(f"wrote {len(files)} snapshots to {OUT_DIR.relative_to(ROOT)} (commit {commit[:7]})")


if __name__ == "__main__":
    main()
