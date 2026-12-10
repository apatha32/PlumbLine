"""Cleaning: personal-data scrubbing, trade normalization, duplicate detection and date repair (plan M1).

Each function reports what it changed, so the data-quality report can show before/after counts.
"""

from __future__ import annotations

import hashlib
import re
import unicodedata
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime

from rapidfuzz import fuzz

# Personal data ----------------------------------------------------------------------------------------
EMAIL = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
# North American numbers as printed in bid documents: (509) 624-1050, 360-379-4450, 360.258.1738.
# A "-" or "." separator (or a bracketed area code) is required, and a decimal point may not come
# before it, so survey coordinates (343923.1349) and drawing station labels (346 348 3503) survive.
PHONE = re.compile(r"(?<![\d.])(?:\+?1[\s.-]?)?(?:\(\d{3}\)\s?|\d{3}[.-])\d{3}[.-]\d{4}(?!\d)")


def scrub_pii(text: str) -> tuple[str, int]:
    """Replace email addresses and phone numbers. Names are left alone: in these documents they are
    mostly public officials and consultants acting in their role (DATA_SOURCES.md)."""
    text, emails = EMAIL.subn("[email]", text)
    text, phones = PHONE.subn("[phone]", text)
    return text, emails + phones


# Trades -----------------------------------------------------------------------------------------------
# Plumbline's own trade labels by MasterFormat division. The labels are ours, not CSI's division titles.
TRADE_BY_DIVISION: dict[str, str] = {
    "00": "procurement & contracting",
    "01": "general requirements",
    "02": "existing conditions & demolition",
    "03": "concrete",
    "04": "masonry",
    "05": "metals",
    "06": "carpentry",
    "07": "roofing & envelope",
    "08": "doors, windows & glazing",
    "09": "finishes",
    "10": "specialties",
    "11": "equipment",
    "12": "furnishings",
    "13": "special construction",
    "14": "conveying",
    "21": "fire protection",
    "22": "plumbing",
    "23": "hvac",
    "25": "controls",
    "26": "electrical",
    "27": "communications",
    "28": "electronic safety & security",
    "31": "earthwork",
    "32": "site improvements",
    "33": "utilities",
    "34": "transportation",
    "35": "waterway & marine",
}
TRADES = sorted(set(TRADE_BY_DIVISION.values()))

# Free-text trade names as they appear in RFI logs, mapped to the labels above.
TRADE_SYNONYMS: dict[str, str] = {
    "general": "general requirements",
    "gc": "general requirements",
    "general contractor": "general requirements",
    "demo": "existing conditions & demolition",
    "demolition": "existing conditions & demolition",
    "abatement": "existing conditions & demolition",
    "hazmat": "existing conditions & demolition",
    "concrete": "concrete",
    "cip concrete": "concrete",
    "rebar": "concrete",
    "masonry": "masonry",
    "steel": "metals",
    "structural steel": "metals",
    "misc metals": "metals",
    "metals": "metals",
    "carpentry": "carpentry",
    "framing": "carpentry",
    "rough carpentry": "carpentry",
    "millwork": "carpentry",
    "roofing": "roofing & envelope",
    "envelope": "roofing & envelope",
    "waterproofing": "roofing & envelope",
    "insulation": "roofing & envelope",
    "doors": "doors, windows & glazing",
    "hardware": "doors, windows & glazing",
    "glazing": "doors, windows & glazing",
    "storefront": "doors, windows & glazing",
    "windows": "doors, windows & glazing",
    "drywall": "finishes",
    "gwb": "finishes",
    "paint": "finishes",
    "painting": "finishes",
    "flooring": "finishes",
    "finishes": "finishes",
    "ceilings": "finishes",
    "specialties": "specialties",
    "signage": "specialties",
    "fire sprinkler": "fire protection",
    "fire protection": "fire protection",
    "sprinklers": "fire protection",
    "plumbing": "plumbing",
    "plumber": "plumbing",
    "mechanical": "hvac",
    "mech": "hvac",
    "hvac": "hvac",
    "controls": "controls",
    "bas": "controls",
    "electrical": "electrical",
    "elec": "electrical",
    "electric": "electrical",
    "electrician": "electrical",
    "low voltage": "communications",
    "data": "communications",
    "telecom": "communications",
    "security": "electronic safety & security",
    "fire alarm": "electronic safety & security",
    "earthwork": "earthwork",
    "excavation": "earthwork",
    "grading": "earthwork",
    "piles": "earthwork",
    "civil": "site improvements",
    "paving": "site improvements",
    "landscape": "site improvements",
    "landscaping": "site improvements",
    "site": "site improvements",
    "utilities": "utilities",
    "storm": "utilities",
    "water": "utilities",
    "sewer": "utilities",
    "marine": "waterway & marine",
}


def trade_for_division(division: str | None) -> str | None:
    return TRADE_BY_DIVISION.get(division or "")


def normalize_trade(raw: str | None) -> str | None:
    """Map a free-text trade ("Elec.", "Mechanical Sub", "HVAC/Plumbing") to one label, or None."""
    if not raw:
        return None
    text = unicodedata.normalize("NFKC", raw).lower()
    text = re.sub(r"\b(sub(contractor)?|contractor|trade|division|div\.?)\b", " ", text)
    text = re.sub(r"[^a-z/& ]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    if m := re.fullmatch(r"(?:div(?:ision)?\.?\s*)?(\d{1,2})", raw.strip().lower()):
        return trade_for_division(m.group(1).zfill(2))
    if text in TRADE_SYNONYMS:
        return TRADE_SYNONYMS[text]
    if text in TRADES:
        return text
    for part in re.split(r"\s*/\s*|\s*&\s*|\s+and\s+", text):  # "hvac/plumbing" -> first known part
        if part in TRADE_SYNONYMS:
            return TRADE_SYNONYMS[part]
    return None


# Duplicates -------------------------------------------------------------------------------------------
def fingerprint(text: str) -> str:
    norm = re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFKC", text).lower()).strip()
    return hashlib.sha256(norm.encode()).hexdigest()


@dataclass(frozen=True)
class Duplicate:
    index: int  # the later item
    of: int  # the earlier item it duplicates
    kind: str  # exact | near
    score: float


def find_duplicates(texts: Sequence[str], near: float = 92.0) -> list[Duplicate]:
    """Exact duplicates by normalized fingerprint; near duplicates by token-set similarity."""
    out: list[Duplicate] = []
    first: dict[str, int] = {}
    kept: list[int] = []
    for i, text in enumerate(texts):
        fp = fingerprint(text)
        if fp in first:
            out.append(Duplicate(i, first[fp], "exact", 100.0))
            continue
        first[fp] = i
        best = max(((fuzz.token_set_ratio(text, texts[j]), j) for j in kept), default=(0.0, -1))
        if best[0] >= near and len(text) > 40:
            out.append(Duplicate(i, best[1], "near", round(best[0], 1)))
            continue
        kept.append(i)
    return out


# Dates ------------------------------------------------------------------------------------------------
MONTHS = {
    m.lower(): i
    for i, m in enumerate(
        [
            "January",
            "February",
            "March",
            "April",
            "May",
            "June",
            "July",
            "August",
            "September",
            "October",
            "November",
            "December",
        ],
        start=1,
    )
}
MONTHS.update({k[:3]: v for k, v in list(MONTHS.items())})
MONTHS["sept"] = 9


@dataclass(frozen=True)
class RepairedDate:
    value: date | None
    note: str | None  # what was repaired, or why it failed; None when the input was already clean


def parse_date(raw: str | None, *, not_after: date | None = None) -> RepairedDate:
    """Parse the date formats found in addenda and RFI logs, repairing the usual damage:
    two-digit years, day/month swaps that only make sense one way, stray punctuation, Excel serials,
    and dates after ``not_after`` (for example, after the log's export date)."""
    if raw is None or not str(raw).strip():
        return RepairedDate(None, "missing")
    text = str(raw).strip().strip(".,;")
    note: str | None = None
    value: date | None = None

    if re.fullmatch(r"\d{5}(?:\.\d+)?", text):  # Excel serial day number
        serial = int(float(text))
        value = date.fromordinal(date(1899, 12, 30).toordinal() + serial)
        note = "excel serial"
    elif m := re.fullmatch(r"(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?", text):
        y, mo, d = map(int, m.groups())
        value = _safe(y, mo, d)
    elif m := re.fullmatch(r"(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})", text):
        a, b, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if y < 100:
            y += 2000
            note = "two-digit year"
        value = _safe(y, a, b)  # US month/day first
        if value is None and (swapped := _safe(y, b, a)):
            value, note = swapped, "day/month swapped"
    elif m := re.search(r"([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})", text):
        mo = MONTHS.get(m.group(1).lower())
        value = _safe(int(m.group(3)), mo, int(m.group(2))) if mo else None
    if value is None:
        return RepairedDate(None, f"unparseable: {text[:40]}")
    if not_after and value > not_after:
        return RepairedDate(None, f"after {not_after.isoformat()}: {value.isoformat()}")
    return RepairedDate(value, note)


def _safe(y: int, mo: int | None, d: int) -> date | None:
    try:
        return date(y, mo or 0, d)
    except ValueError:
        return None


ADDENDUM_DATE = re.compile(
    r"\bDATE:\s*(?P<a>[A-Za-z]+\.?\s+\d{1,2},?\s+\d{4})"
    r"|^(?P<b>\d{1,2}/\d{1,2}/\d{2,4})\s*$"
    r"|(?P<c>[A-Za-z]+\s+\d{1,2},\s+\d{4})",
    re.MULTILINE,
)


ANY_DATE = re.compile(r"\b(?:[A-Z][a-z]+\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}/\d{1,2}/\d{2,4})\b")


def addendum_date(first_page: str) -> RepairedDate:
    """The issue date of an addendum: "DATE: May 15, 2026", a "09/03/2025" line, or a long-form date.

    The stated date is checked against the other dates on the page. If it is months earlier than all of
    them and changing only its year makes it fit, the year is a typo and is repaired (seen: an addendum
    dated "February 13, 2025" that is signed 02/12/2026 and reports a pre-bid meeting held January 27,
    2026)."""
    today = datetime.now().date()
    stated: RepairedDate | None = None
    matches = list(ADDENDUM_DATE.finditer(first_page))
    for group in ("a", "b", "c"):  # an explicit "DATE:" field first, then a date line, then any date
        for m in matches:
            if m.group(group) and (parsed := parse_date(m.group(group), not_after=today)).value:
                stated = parsed
                break
        if stated:
            break
    if stated is None or stated.value is None:
        return RepairedDate(None, "no issue date found")
    others = [
        d for m in ANY_DATE.finditer(first_page) if (d := parse_date(m.group(0), not_after=today).value)
    ]
    latest = max(others, default=stated.value)
    if (latest - stated.value).days > 180:
        candidate = _safe(latest.year, stated.value.month, stated.value.day)
        if candidate and abs((latest - candidate).days) <= 60:
            return RepairedDate(
                candidate, f"year typo: stated {stated.value.isoformat()}, page dates {latest}"
            )
    return stated


# RFI logs ---------------------------------------------------------------------------------------------
@dataclass
class CleanedRfi:
    number: str
    question: str
    answer: str | None
    opened: date | None
    closed: date | None
    status: str  # open | closed | unknown
    trade: str | None
    csi_number: str | None
    division: str | None
    responsible_party: str | None
    issues: list[str]


@dataclass
class LogCleaningReport:
    rows_in: int = 0
    rows_out: int = 0
    duplicates_removed: int = 0
    dates_repaired: dict[str, int] | None = None
    dates_rejected: int = 0
    trades_normalized: int = 0
    trades_filled_from_section: int = 0
    trades_missing: int = 0
    closed_before_opened: int = 0


def _section(raw: str | None) -> str | None:
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) != 6:
        return None
    return f"{digits[:2]} {digits[2:4]} {digits[4:]}"


def clean_rfi_log(
    rows: Sequence[dict], columns: dict[str, str], *, exported: date
) -> tuple[list[CleanedRfi], LogCleaningReport]:
    """Clean an RFI log export. ``columns`` maps our fields (number, question, answer, opened, closed,
    trade, section, ball_in_court, status) to the export's column names."""
    report = LogCleaningReport(rows_in=len(rows), dates_repaired={})
    assert report.dates_repaired is not None
    get = lambda r, k: str(r.get(columns[k], "")).strip() if k in columns else ""  # noqa: E731
    # A duplicate is the same RFI number with (nearly) the same text: a row pasted twice. Similar text
    # under different numbers is common in real logs (boilerplate wording) and is not a duplicate.
    dup_index: set[int] = set()
    reused_numbers: set[int] = set()
    by_number: dict[str, int] = {}
    for i, row in enumerate(rows):
        number = get(row, "number")
        if not number:
            continue
        if number in by_number:
            first = by_number[number]
            if fuzz.token_set_ratio(get(row, "question"), get(rows[first], "question")) >= 92:
                dup_index.add(i)
            else:
                reused_numbers.add(i)
        else:
            by_number[number] = i
    report.duplicates_removed = len(dup_index)
    out: list[CleanedRfi] = []
    for i, row in enumerate(rows):
        if i in dup_index:
            continue
        issues: list[str] = ["RFI number reused with different text"] if i in reused_numbers else []
        dates: list[date | None] = []
        for key in ("opened", "closed"):
            raw = get(row, key)
            if not raw:
                dates.append(None)
                continue
            parsed = parse_date(raw, not_after=exported)
            if parsed.note and parsed.value:
                report.dates_repaired[parsed.note] = report.dates_repaired.get(parsed.note, 0) + 1
            if parsed.value is None:
                report.dates_rejected += 1
                issues.append(f"{key} date rejected: {parsed.note}")
            dates.append(parsed.value)
        opened, closed = dates
        if opened and closed and closed < opened:
            report.closed_before_opened += 1
            issues.append("answered before submitted; answer date dropped")
            closed = None
        csi = _section(get(row, "section"))
        raw_trade = get(row, "trade")
        trade = normalize_trade(raw_trade)
        if trade and trade != raw_trade:
            report.trades_normalized += 1
        if trade is None and csi:
            trade = trade_for_division(csi[:2])
            if trade:
                report.trades_filled_from_section += 1
                issues.append("trade filled from spec section")
        if trade is None:
            report.trades_missing += 1
        status_raw = get(row, "status").lower()
        if closed or status_raw == "closed":
            status = "closed"
        elif status_raw in ("open", "pending", "in review"):
            status = "open"
        else:
            status = "unknown"
        if status == "closed" and closed is None:
            issues.append("closed without an answer date")
        out.append(
            CleanedRfi(
                number=get(row, "number"),
                question=re.sub(r"\s+", " ", get(row, "question")),
                answer=get(row, "answer") or None,
                opened=opened,
                closed=closed,
                status=status,
                trade=trade,
                csi_number=csi,
                division=csi[:2] if csi else None,
                responsible_party=get(row, "ball_in_court") or None,
                issues=issues,
            )
        )
    report.rows_out = len(out)
    return out, report
