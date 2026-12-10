"""Labelling files and agreement for the real bid questions (ml/labeling/README.md, ADR-028).

export     writes data/labels/overlap_blind.csv: context columns plus empty label columns, no pre-labels
seal       writes the SHA-256 of Claude's pre-labels to evals/labels/prelabels_claude.sha256 (committed)
verify     checks the pre-labels file still matches the seal
agreement  Cohen's kappa on division, top-1 and top-5 agreement on sections, once the human is done
"""

import argparse
import csv
import hashlib
import json
import os
import re
import sys
from collections import Counter
from collections.abc import Iterable
from dataclasses import asdict, dataclass
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

from plumbline.docs.specs import normalize_number

ROOT = Path(__file__).resolve().parents[3]
LABEL_DIR = ROOT / "data" / "labels"
BLIND = LABEL_DIR / "overlap_blind.csv"
PRELABELS = LABEL_DIR / "prelabels_claude.csv"
SEAL = ROOT / "evals" / "labels" / "prelabels_claude.sha256"
STATUS = ROOT / "evals" / "labels" / "status.json"  # counts only; committed, read by the dashboard
AGREEMENT = ROOT / "evals" / "labels" / "agreement.json"

CONTEXT_COLUMNS = ["item_id", "project", "addendum", "question", "answer"]
LABEL_COLUMNS = ["division", "primary", "related", "unsure", "notes"]
COLUMNS = CONTEXT_COLUMNS + LABEL_COLUMNS
DIVISION = re.compile(r"^\d{2}$")


def load_items(conn: psycopg.Connection) -> list[dict]:
    """Real bid questions in a stable order. item_id is '<project code>/<number>' and survives re-ingest."""
    rows: list[dict] = conn.execute(  # type: ignore[assignment]  # dict_row connection
        """select split_part(p.name, ' ', 1) as code, p.name as project, r.number, r.question, r.answer,
                  d.title as addendum
             from rfis r join projects p on p.id = r.project_id
             left join documents d on d.id = r.source_document_id
            where r.phase = 'bid' and not r.is_synthetic and r.duplicate_of is null
            order by p.name, d.addendum_no nulls last, r.number"""
    ).fetchall()
    # number is "A2-Q10": sort numerically within an addendum, not as text
    rows.sort(key=lambda r: (r["project"], *_number_key(r["number"])))
    return [
        {
            "item_id": f"{r['code']}/{r['number']}",
            "project": r["project"],
            "addendum": r["addendum"] or "",
            "question": r["question"],
            "answer": r["answer"] or "",
        }
        for r in rows
    ]


def _number_key(number: str) -> tuple[int, int]:
    m = re.fullmatch(r"A(\d+)-Q(\d+)", number)
    return (int(m.group(1)), int(m.group(2))) if m else (0, 0)


def write_csv(path: Path, rows: Iterable[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS)
        w.writeheader()
        for r in rows:
            w.writerow({c: r.get(c, "") for c in COLUMNS})


def read_csv(path: Path) -> dict[str, dict]:
    with path.open(newline="", encoding="utf-8") as f:
        return {r["item_id"]: r for r in csv.DictReader(f)}


def export_blind(items: list[dict], path: Path = BLIND) -> None:
    if path.exists():
        raise FileExistsError(f"{path} exists; it may hold labels. Move it away first.")
    write_csv(path, items)


# Sealing ----------------------------------------------------------------------------------------------
def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def seal(prelabels: Path = PRELABELS, seal_path: Path = SEAL) -> str:
    digest = sha256(prelabels)
    seal_path.parent.mkdir(parents=True, exist_ok=True)
    seal_path.write_text(f"{digest}  {prelabels.name}\n")
    return digest


def verify(prelabels: Path = PRELABELS, seal_path: Path = SEAL) -> bool:
    return seal_path.read_text().split()[0] == sha256(prelabels)


# Agreement --------------------------------------------------------------------------------------------
def cohen_kappa(a: list[str], b: list[str]) -> float:
    """Cohen's kappa for two raters over the same items. 1.0 when both agree on a single category."""
    if len(a) != len(b) or not a:
        raise ValueError("need two equal-length, non-empty label lists")
    n = len(a)
    observed = sum(x == y for x, y in zip(a, b, strict=True)) / n
    ca, cb = Counter(a), Counter(b)
    expected = sum(ca[k] * cb[k] for k in ca.keys() | cb.keys()) / (n * n)
    if expected == 1.0:
        return 1.0
    return (observed - expected) / (1 - expected)


def parse_refs(field: str) -> list[str]:
    """'03 30 00; C-101' -> ['03 30 00', 'C101']; 'none' and blanks -> []. Order is kept.

    Sheets lose spaces and hyphens, so 'GE 04', 'GE-04' and 'GE04' (as the database stores it) match."""
    out: list[str] = []
    for raw in field.split(";"):
        token = raw.strip()
        if not token or token.lower() == "none":
            continue
        number = normalize_number(token) if re.fullmatch(r"[\d\s.]{5,10}", token) else None
        ref = number or re.sub(r"[\s-]+", "", token.upper())
        if ref not in out:
            out.append(ref)
    return out


@dataclass
class Agreement:
    items: int
    division_items: int
    division_kappa: float | None
    division_agreement: float | None
    primary_top1_agreement: float | None  # first primary ref equal, over items where both gave one
    top5_overlap: float | None  # mean Jaccard of the first 5 refs (primary then related)
    both_none: int  # both said no section answers it
    unsure_human: int
    disagreements: list[dict]


def agreement(human: dict[str, dict], claude: dict[str, dict]) -> Agreement:
    ids = [i for i in human if i in claude]
    div = [
        (human[i]["division"].strip(), claude[i]["division"].strip())
        for i in ids
        if DIVISION.match(human[i]["division"].strip()) and DIVISION.match(claude[i]["division"].strip())
    ]
    top1: list[bool] = []
    jaccard: list[float] = []
    both_none = 0
    disagreements: list[dict] = []
    for i in ids:
        hp, cp = parse_refs(human[i]["primary"]), parse_refs(claude[i]["primary"])
        h5 = (hp + parse_refs(human[i]["related"]))[:5]
        c5 = (cp + parse_refs(claude[i]["related"]))[:5]
        if hp and cp:
            top1.append(hp[0] == cp[0])
        if not h5 and not c5:
            both_none += 1
        else:
            jaccard.append(len(set(h5) & set(c5)) / len(set(h5) | set(c5)))
        if human[i]["division"].strip() != claude[i]["division"].strip() or (hp and cp and hp[0] != cp[0]):
            disagreements.append(
                {
                    "item_id": i,
                    "division": [human[i]["division"], claude[i]["division"]],
                    "primary": [hp, cp],
                }
            )
    mean = lambda xs: round(sum(xs) / len(xs), 3) if xs else None  # noqa: E731
    return Agreement(
        items=len(ids),
        division_items=len(div),
        division_kappa=round(cohen_kappa([h for h, _ in div], [c for _, c in div]), 3) if div else None,
        division_agreement=mean([h == c for h, c in div]),
        primary_top1_agreement=mean(top1),
        top5_overlap=mean(jaccard),
        both_none=both_none,
        unsure_human=sum(human[i]["unsure"].strip() == "1" for i in ids),
        disagreements=disagreements,
    )


def status(blind: Path = BLIND) -> dict:
    """How far the human is through the blind overlap file. Counts only, no item text."""
    rows = read_csv(blind) if blind.exists() else {}
    return {
        "overlap_items": len(rows),
        "overlap_labelled": sum(1 for r in rows.values() if DIVISION.match(r["division"].strip())),
        "prelabels_sealed": SEAL.exists(),
    }


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="python -m plumbline.data.labels")
    ap.add_argument("command", choices=["export", "seal", "verify", "status", "agreement"])
    args = ap.parse_args(argv)
    if args.command == "export":
        with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:  # type: ignore[arg-type]
            items = load_items(conn)
        export_blind(items)
        print(f"wrote {len(items)} items to {BLIND.relative_to(ROOT)}")
    elif args.command == "seal":
        print(f"sealed {PRELABELS.name}: {seal()}")
    elif args.command == "verify":
        ok = verify()
        print("pre-labels match the seal" if ok else "pre-labels DO NOT match the seal")
        sys.exit(0 if ok else 1)
    elif args.command == "status":
        result = status()
        STATUS.write_text(json.dumps(result, indent=2) + "\n")
        print(json.dumps(result))
    else:
        if not verify():
            sys.exit("pre-labels do not match the committed seal; agreement would not be blind")
        result = asdict(agreement(read_csv(BLIND), read_csv(PRELABELS)))
        AGREEMENT.write_text(json.dumps(result, indent=2) + "\n")
        print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
