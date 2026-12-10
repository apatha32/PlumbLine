"""Synthetic construction-phase RFI logs, grounded in real projects' spec sections and sheets (ADR-025).

**Everything this module produces is synthetic.** It exists so the survival, routing and change-order
pipelines can be exercised end to end at a realistic scale while real dated RFI logs are unavailable
(ADR-020). Its timing parameters are stated assumptions, not measurements, and no number computed on
its output is ever published as a result.

What is real: the spec sections (number, division, printed title, length) and the sheet numbers each
synthetic RFI points at, taken from one real project.

What is assumed (ParamsV1, documented in ADR-025): how many RFIs a project gets, when they are opened,
which sections draw them, how long each takes to answer, and how often one becomes a change order.

The generator writes two things per project:

* the **truth**: clean rows with every hidden variable kept in ``attributes``;
* a **raw export**: the same log as a contractor's spreadsheet might look, with mixed date formats,
  free-text trade names, duplicate rows, gaps and typos. Cleaning must recover the truth from it, which
  is how the cleaning step is measured (data-quality report).
"""

from __future__ import annotations

import math
import random
from dataclasses import asdict, dataclass, field
from datetime import date, timedelta

from plumbline.data.clean import trade_for_division

GENERATOR_VERSION = "synth-rfi-v1"


@dataclass(frozen=True)
class Section:
    csi_number: str
    division: str
    title: str | None
    pages: int


@dataclass(frozen=True)
class ProjectStructure:
    code: str
    name: str
    sections: list[Section]
    sheets: list[str]  # resolved sheet numbers


@dataclass(frozen=True)
class ParamsV1:
    """Stated assumptions. None is calibrated to real data; ADR-025 says how they would be."""

    rfis_per_section: float = 0.9  # mean RFIs per technical section (divisions 02-49)
    months_per_100_pages: float = 1.1  # construction duration grows with the spec book
    min_months: int = 6
    max_months: int = 20
    data_date_fraction: float = 0.75  # the log is exported three quarters of the way through
    # Median days to answer, by trade; sigma is the lognormal spread.
    median_days: dict[str, float] = field(
        default_factory=lambda: {
            "general requirements": 5,
            "existing conditions & demolition": 6,
            "concrete": 7,
            "metals": 9,
            "carpentry": 7,
            "roofing & envelope": 9,
            "doors, windows & glazing": 10,
            "finishes": 6,
            "plumbing": 10,
            "hvac": 12,
            "electrical": 11,
            "earthwork": 6,
            "site improvements": 7,
            "utilities": 9,
        }
    )
    default_median_days: float = 8
    sigma: float = 0.75
    design_change_rate: float = 0.18  # share of RFIs that need a design change
    design_change_multiplier: float = 2.4  # ...and take this much longer
    engineer_multiplier: float = 1.3  # questions routed to a consultant engineer take longer
    project_effect_sigma: float = 0.2  # per-project responsiveness
    co_base_rate: float = 0.08  # change order without a design change
    co_design_change_rate: float = 0.45  # change order with one
    # Raw-export damage rates.
    duplicate_rate: float = 0.03
    missing_trade_rate: float = 0.04
    date_format_mix: tuple[str, ...] = ("iso", "us", "us2", "long", "excel")
    day_month_swap_rate: float = 0.02
    future_typo_rate: float = 0.005


ENGINEERED = {"metals", "concrete", "hvac", "plumbing", "electrical", "earthwork", "utilities"}

QUESTION_TEMPLATES = [
    "Sheet {sheet} and Section {csi} ({title}) disagree on {topic}. Please confirm which governs.",
    "Section {csi} ({title}) calls for {topic}, but sheet {sheet} does not show it. Please clarify.",
    "Please confirm {topic} at the location shown on sheet {sheet}; Section {csi} is silent on it.",
    "Can an equal product be substituted for {topic} specified in Section {csi} ({title})?",
    "Existing conditions near sheet {sheet} differ from the drawings. How should {topic} be handled "
    "under Section {csi}?",
]
TOPICS = {
    "concrete": ["slab thickness", "rebar lap length", "control joint spacing", "mix design strength"],
    "metals": ["connection details", "galvanizing of exposed steel", "railing post spacing"],
    "carpentry": ["blocking at wall-mounted items", "sheathing nailing", "truss bearing"],
    "roofing & envelope": ["membrane termination", "flashing at penetrations", "insulation thickness"],
    "doors, windows & glazing": ["door hardware set", "frame anchor type", "glazing type"],
    "finishes": ["paint system", "floor transition", "ceiling height"],
    "plumbing": ["fixture rough-in height", "cleanout locations", "pipe material"],
    "hvac": ["duct routing", "equipment clearance", "thermostat location"],
    "electrical": ["panel location", "fixture type", "circuiting of exterior lights"],
    "earthwork": ["subgrade preparation", "import fill material", "compaction requirement"],
    "site improvements": ["paving section", "curb transition", "planting soil depth"],
    "utilities": ["pipe depth", "connection to existing main", "trench backfill"],
}
DEFAULT_TOPICS = ["the extent of work", "the required submittal", "the installation sequence"]


@dataclass
class SyntheticRfi:
    project_code: str
    number: str
    question: str
    answer: str | None
    opened: date
    closed: date | None  # None: still open at the export date (right-censored)
    csi_number: str
    division: str
    trade: str | None
    responsible_party: str
    sheet: str | None
    attributes: dict


def _duration_months(structure: ProjectStructure, p: ParamsV1) -> int:
    pages = sum(s.pages for s in structure.sections)
    return max(p.min_months, min(p.max_months, round(pages / 100 * p.months_per_100_pages) + p.min_months))


def generate(
    structure: ProjectStructure, start: date, seed: int, p: ParamsV1 | None = None
) -> list[SyntheticRfi]:
    """One synthetic RFI log for one real project's structure. Deterministic for a given seed."""
    p = p or ParamsV1()
    rng = random.Random(seed)
    technical = [s for s in structure.sections if s.division not in ("00", "01")]
    if not technical:
        return []
    months = _duration_months(structure, p)
    days = months * 30
    data_date = start + timedelta(days=int(days * p.data_date_fraction))
    n = _poisson(rng, p.rfis_per_section * len(technical))
    weights = [max(1, s.pages) for s in technical]  # longer sections draw more questions
    project_effect = math.exp(rng.gauss(0, p.project_effect_sigma))
    rows: list[SyntheticRfi] = []
    for i in range(n):
        section = rng.choices(technical, weights)[0]
        trade = trade_for_division(section.division)
        opened = start + timedelta(days=int(rng.betavariate(2, 3) * days * 0.95))
        if opened > data_date:
            continue  # not yet asked at the export date
        design_change = rng.random() < p.design_change_rate
        engineer = trade in ENGINEERED and rng.random() < 0.7
        median = p.median_days.get(trade or "", p.default_median_days) * project_effect
        median *= p.design_change_multiplier if design_change else 1
        median *= p.engineer_multiplier if engineer else 1
        days_to_answer = max(1, round(rng.lognormvariate(math.log(median), p.sigma)))
        answered = opened + timedelta(days=days_to_answer)
        closed = answered if answered <= data_date else None
        change_order = rng.random() < (p.co_design_change_rate if design_change else p.co_base_rate)
        sheet = rng.choice(structure.sheets) if structure.sheets else None
        topic = rng.choice(TOPICS.get(trade or "", DEFAULT_TOPICS))
        template = rng.choice(QUESTION_TEMPLATES if sheet else QUESTION_TEMPLATES[3:4])
        question = template.format(
            sheet=sheet, csi=section.csi_number, title=(section.title or "").title(), topic=topic
        )
        answer = None
        if closed:
            answer = (
                f"Revised detail to follow; see forthcoming bulletin for {topic}."
                if design_change
                else f"Follow Section {section.csi_number}; {topic} as specified."
            )
        rows.append(
            SyntheticRfi(
                project_code=structure.code,
                number=f"RFI-{i + 1:03d}",
                question=question,
                answer=answer,
                opened=opened,
                closed=closed,
                csi_number=section.csi_number,
                division=section.division,
                trade=trade,
                responsible_party="engineer" if engineer else "architect",
                sheet=sheet,
                attributes={
                    "design_change": design_change,
                    "change_order": change_order,
                    "days_to_answer_true": days_to_answer,
                    "data_date": data_date.isoformat(),
                    "generator_version": GENERATOR_VERSION,
                    "seed": seed,
                },
            )
        )
    rows.sort(key=lambda r: r.opened)
    for k, row in enumerate(rows, start=1):
        row.number = f"RFI-{k:03d}"
    return rows


def _poisson(rng: random.Random, mean: float) -> int:
    # Knuth for small means; normal approximation above (means here are tens to a few hundred).
    if mean > 50:
        return max(0, round(rng.gauss(mean, math.sqrt(mean))))
    limit, k, prod = math.exp(-mean), 0, rng.random()
    while prod > limit:
        k += 1
        prod *= rng.random()
    return k


# Raw export: the same log, as messy as a real one -----------------------------------------------------
TRADE_SPELLINGS = {
    "electrical": ["Electrical", "Elec.", "ELECTRICAL SUB", "electric"],
    "hvac": ["Mechanical", "HVAC", "Mech", "mechanical sub"],
    "plumbing": ["Plumbing", "Plumber", "PLUMBING"],
    "concrete": ["Concrete", "CIP Concrete", "concrete sub"],
    "earthwork": ["Earthwork", "Excavation", "Grading"],
    "site improvements": ["Civil", "Site", "Paving", "Landscaping"],
    "finishes": ["Finishes", "Drywall", "Paint", "GWB"],
    "roofing & envelope": ["Roofing", "Envelope", "roofing contractor"],
    "doors, windows & glazing": ["Doors", "Glazing", "Storefront", "Hardware"],
    "metals": ["Steel", "Misc Metals", "Structural Steel"],
    "carpentry": ["Carpentry", "Framing", "Rough Carpentry"],
    "utilities": ["Utilities", "Storm", "Water"],
}


def _fmt(d: date, style: str) -> str:
    if style == "iso":
        return d.isoformat()
    if style == "us":
        return f"{d.month}/{d.day}/{d.year}"
    if style == "us2":
        return f"{d.month}/{d.day}/{d.year % 100:02d}"
    if style == "long":
        return d.strftime("%b %d, %Y").replace(" 0", " ")
    return str(d.toordinal() - date(1899, 12, 30).toordinal())  # Excel serial


def messy_export(rows: list[SyntheticRfi], seed: int, p: ParamsV1 | None = None) -> tuple[list[dict], dict]:
    """Rows as a contractor's spreadsheet export, plus a ledger of every damage applied (for scoring)."""
    p = p or ParamsV1()
    rng = random.Random(seed + 1)
    out: list[dict] = []
    ledger = {"duplicates": 0, "missing_trade": 0, "day_month_swaps": 0, "future_typos": 0, "date_styles": {}}
    for row in rows:
        style = rng.choice(p.date_format_mix)
        ledger["date_styles"][style] = ledger["date_styles"].get(style, 0) + 1
        opened = _fmt(row.opened, style)
        if style in ("us", "us2") and row.opened.day > 12 and rng.random() < p.day_month_swap_rate * 10:
            opened = f"{row.opened.day}/{row.opened.month}/{row.opened.year}"  # entered day-first
            ledger["day_month_swaps"] += 1
        closed = _fmt(row.closed, style) if row.closed else ""
        if row.closed and rng.random() < p.future_typo_rate:
            closed = _fmt(row.closed.replace(year=row.closed.year + 10), "us")
            ledger["future_typos"] += 1
        trade = rng.choice(TRADE_SPELLINGS.get(row.trade or "", [row.trade or ""]))
        if rng.random() < p.missing_trade_rate:
            trade = ""
            ledger["missing_trade"] += 1
        raw = {
            "RFI #": row.number,
            "Subject / Question": row.question,
            "Response": row.answer or "",
            "Date Submitted": opened,
            "Date Answered": closed,
            "Trade": trade,
            "Spec Section": row.csi_number.replace(" ", "") if rng.random() < 0.5 else row.csi_number,
            "Ball In Court": row.responsible_party.title() if not row.closed else "",
            "Status": "Closed" if row.closed else rng.choice(["Open", "OPEN", "Pending"]),
        }
        out.append(raw)
        if rng.random() < p.duplicate_rate:  # the same RFI pasted twice, sometimes re-typed
            dup = dict(raw)
            dup["Subject / Question"] = raw["Subject / Question"].replace(". ", ".  ")
            out.append(dup)
            ledger["duplicates"] += 1
    return out, ledger


def truth_dict(row: SyntheticRfi) -> dict:
    d = asdict(row)
    d["opened"] = row.opened.isoformat()
    d["closed"] = row.closed.isoformat() if row.closed else None
    return d


# Loading: real structure in, synthetic twin project out ------------------------------------------------
LOG_COLUMNS = {
    "number": "RFI #",
    "question": "Subject / Question",
    "answer": "Response",
    "opened": "Date Submitted",
    "closed": "Date Answered",
    "trade": "Trade",
    "section": "Spec Section",
    "ball_in_court": "Ball In Court",
    "status": "Status",
}
SYNTHETIC_PREFIX = "SYNTHETIC twin of "


def load_structures(conn) -> list[ProjectStructure]:
    projects = conn.execute(
        "select id, name from projects where not is_synthetic and not is_demo order by name"
    ).fetchall()
    out = []
    for p in projects:
        sections = conn.execute(
            """select csi_number, division, title, page_end - page_start + 1 as pages
                 from spec_sections where project_id = %s order by page_start""",
            (p["id"],),
        ).fetchall()
        sheets = conn.execute(
            """select distinct sheet_number from sheets where project_id = %s and sheet_number is not null
                order by 1""",
            (p["id"],),
        ).fetchall()
        if sections:
            code, _, name = p["name"].partition(" ")
            out.append(
                ProjectStructure(
                    code, name, [Section(**s) for s in sections], [s["sheet_number"] for s in sheets]
                )
            )
    return out


def run(conn, out_dir, start: date, seed: int, exported: date) -> dict:
    """Generate, export, clean and load one synthetic log per real project. Returns round-trip metrics."""
    import csv
    import json

    from psycopg.types.json import Jsonb

    from plumbline.data.clean import clean_rfi_log

    out_dir.mkdir(parents=True, exist_ok=True)
    metrics: dict = {"generator_version": GENERATOR_VERSION, "seed": seed, "projects": {}}
    for k, structure in enumerate(load_structures(conn)):
        rows = generate(structure, start, seed + k)
        raw, ledger = messy_export(rows, seed + k)
        with (out_dir / f"{structure.code}_raw_export.csv").open("w", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=list(LOG_COLUMNS.values()))
            writer.writeheader()
            writer.writerows(raw)
        (out_dir / f"{structure.code}_truth.json").write_text(
            json.dumps([truth_dict(r) for r in rows], indent=1)
        )
        cleaned, report = clean_rfi_log(raw, LOG_COLUMNS, exported=exported)
        truth = {r.number: r for r in rows}
        name = f"{SYNTHETIC_PREFIX}{structure.code} {structure.name}"
        with conn.transaction():
            conn.execute("delete from projects where name = %s", (name,))
            project_id = conn.execute(
                """insert into projects (name, owner_org, is_synthetic)
                   values (%s, 'synthetic', true) returning id""",
                (name,),
            ).fetchone()["id"]
            for c in cleaned:
                t = truth[c.number]
                conn.execute(
                    """insert into rfis (project_id, phase, number, question, answer, opened_at,
                                         closed_at, status, responsible_party, csi_division, trade,
                                         is_synthetic, generator_version, attributes)
                       values (%s, 'construction', %s, %s, %s, %s, %s, %s, %s, %s, %s, true, %s, %s)""",
                    (
                        project_id,
                        c.number,
                        c.question,
                        c.answer,
                        c.opened,
                        c.closed,
                        c.status,
                        c.responsible_party,
                        c.division,
                        c.trade,
                        GENERATOR_VERSION,
                        Jsonb(
                            {**t.attributes, "sheet": t.sheet, "csi_number": t.csi_number, "issues": c.issues}
                        ),
                    ),
                )
        metrics["projects"][structure.code] = {
            "rfis_true": len(rows),
            "open_at_export": sum(r.closed is None for r in rows),
            "raw_rows": len(raw),
            "damage": ledger,
            "cleaning": asdict(report),
            "recovered": {
                "rows": len(cleaned),
                "opened_exact": sum(c.opened == truth[c.number].opened for c in cleaned),
                "closed_exact": sum(c.closed == truth[c.number].closed for c in cleaned),
                "trade_exact": sum(c.trade == truth[c.number].trade for c in cleaned),
            },
        }
    return metrics


def main() -> None:
    import argparse
    import json
    from pathlib import Path

    from plumbline.db import connect
    from plumbline.logging import configure_logging

    parser = argparse.ArgumentParser(description="Generate synthetic RFI logs on real project structure.")
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--start", type=date.fromisoformat, default=date(2025, 3, 3))
    parser.add_argument("--exported", type=date.fromisoformat, default=date(2026, 12, 10))
    parser.add_argument("--out", type=Path, default=Path("data/synthetic"))
    args = parser.parse_args()
    configure_logging("INFO")
    with connect() as conn:
        metrics = run(conn, args.out, args.start, args.seed, args.exported)
    (args.out / "round_trip.json").write_text(json.dumps(metrics, indent=2, default=str) + "\n")
    print(
        json.dumps(
            {k: v["recovered"] | {"rfis_true": v["rfis_true"]} for k, v in metrics["projects"].items()}
        )
    )


if __name__ == "__main__":
    main()
