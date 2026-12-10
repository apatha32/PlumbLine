"""Drawing sheet identification: which sheet (e.g. ``A4.00``, ``G-001``) is on each page, and its discipline.

Title blocks move with page rotation and differ by firm, so position alone is unreliable. What holds
across our sets is that the sheet number is the largest identifier-shaped text on the page. We combine
that with the cover sheet's index (the identifiers listed on the first pages, in order):

1. Candidates are identifier-shaped tokens with their glyph height.
2. If the index is usable, candidates are restricted to index entries; otherwise to known discipline
   prefixes.
3. Tokens on most pages (job and CAD numbers) are boilerplate and dropped.
4. The candidate in the largest type wins; on a tie, the one at the page's expected index position.

A set that prints "GE 04 - SHEET 4" or "SHEET 4 OF 14" falls back to that label.
Pages where nothing qualifies stay unresolved and are counted in the data-quality report.
"""

from __future__ import annotations

import re
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

import pypdfium2 as pdfium

SHEET_ID = re.compile(r"\b([A-Z]{1,3})[-.]?(\d{1,3}(?:\.\d{1,2})?)[A-Z]?\b")

# Discipline by sheet prefix (US National CAD Standard designators, plus prefixes seen in our sets).
DISCIPLINES: dict[str, str] = {
    "G": "general",
    "H": "hazardous materials",
    "V": "survey",
    "B": "geotechnical",
    "C": "civil",
    "RD": "civil",
    "L": "landscape",
    "S": "structural",
    "A": "architectural",
    "AA": "architectural",
    "AD": "architectural",
    "I": "interiors",
    "Q": "equipment",
    "F": "fire protection",
    "FP": "fire protection",
    "P": "plumbing",
    "D": "process",
    "M": "mechanical",
    "ME": "mechanical",
    "MD": "mechanical",
    "E": "electrical",
    "ED": "electrical",
    "T": "telecommunications",
}
# First-letter fallback only for NCS-shaped numbers ("AW1.1", "E-001"), never for project codes ("TRL01").
NCS_SHAPE = re.compile(r"^[A-Z]{1,2}(?:\d{1,2}\.\d{1,2}|-\d{3})$")
CODE_SHEET = re.compile(r"\b([A-Z]{2,3})\s?(\d{2})\s*[-\u2013]\s*SHEET\s+\d{1,3}\b")  # "GE 04 - SHEET 4"
SHEET_OF = re.compile(r"\bSHEET\s+(\d{1,3})\s+OF\s+\d{1,3}\b")  # "SHEET 4 OF 14"
MIN_SHEET_GLYPH = 9.0  # points; sheet numbers in title blocks are set large
INDEX_PAGES = 2
BOILERPLATE_SHARE = 0.4  # a token on more pages than this is title-block boilerplate (job no., CAD no.)
BOILERPLATE_MIN_PAGES = 5  # ...and on at least this many pages, so small sets keep their cross-references


@dataclass(frozen=True)
class Candidate:
    token: str
    prefix: str
    height: float


@dataclass(frozen=True)
class SheetRef:
    page_no: int
    sheet_number: str | None
    discipline: str | None
    method: str  # index | prefix | sheet_label | unresolved


def discipline_for(sheet_number: str, overrides: dict[str, str] | None = None) -> str | None:
    """Discipline from the prefix. ``overrides`` carries project codes defined in a set's own index
    (recorded in the manifest), e.g. ``{"TR": "structural"}`` for "BOARDWALK (TR)"."""
    number = sheet_number.replace(" ", "")
    m = SHEET_ID.match(number)
    if not m:
        return None
    prefix = m.group(1)
    if overrides and prefix in overrides:
        return overrides[prefix]
    if prefix in DISCIPLINES:
        return DISCIPLINES[prefix]
    if NCS_SHAPE.match(number):
        return DISCIPLINES.get(prefix[0])
    return None


def normalize(token: str) -> str:
    return token.replace(" ", "").upper()


def sheet_label(page: pdfium.PdfPage) -> str | None:
    """For sets whose title block says "GE 04 - SHEET 4" or "SHEET 4 OF 14" instead of a large number."""
    tp = page.get_textpage()
    try:
        text = tp.get_text_range()
    finally:
        tp.close()
    if m := CODE_SHEET.search(text):
        return f"{m.group(1)}{m.group(2)}"
    if m := SHEET_OF.search(text):
        return f"SHEET {m.group(1)}"
    return None


def candidates(page: pdfium.PdfPage) -> list[Candidate]:
    tp = page.get_textpage()
    try:
        text = tp.get_text_range()
        out: list[Candidate] = []
        for m in SHEET_ID.finditer(text):
            _left, bottom, _right, top = tp.get_charbox(m.start())
            out.append(Candidate(normalize(m.group(0)), m.group(1), abs(top - bottom)))
        return out
    finally:
        tp.close()


def index_ids(first_pages: Sequence[list[Candidate]]) -> list[str]:
    seen: dict[str, None] = {}
    for cands in first_pages:
        for c in cands:
            if c.prefix in DISCIPLINES or c.prefix[0] in DISCIPLINES:
                seen.setdefault(c.token, None)
    return list(seen)


def pick(cands: list[Candidate], allowed: set[str] | None, expected: str | None) -> tuple[str | None, str]:
    pool = [c for c in cands if c.height >= MIN_SHEET_GLYPH]
    if allowed is not None:
        pool_idx = [c for c in pool if c.token in allowed]
        if pool_idx:
            best = max(c.height for c in pool_idx)
            top = [c for c in pool_idx if c.height >= best - 0.5]
            chosen = next((c for c in top if c.token == expected), top[0])
            return chosen.token, "index"
    pool_pref = [c for c in pool if c.prefix in DISCIPLINES]
    if pool_pref:
        return max(pool_pref, key=lambda c: c.height).token, "prefix"
    return None, "unresolved"


def resolve(
    per_page: Sequence[list[Candidate]],
    labels: Sequence[str | None],
    prefix_overrides: dict[str, str] | None = None,
) -> list[SheetRef]:
    """Pure core of :func:`identify_sheets`: candidates and labels per page in, one SheetRef per page out."""
    # A sheet number appears on its own page (and maybe the index); a job or CAD number is on every page.
    share: dict[str, int] = {}
    for cands in per_page:
        for token in {c.token for c in cands}:
            share[token] = share.get(token, 0) + 1
    n_pages = len(per_page)
    boiler = {t for t, n in share.items() if n >= BOILERPLATE_MIN_PAGES and n > BOILERPLATE_SHARE * n_pages}
    pages = [[c for c in cands if c.token not in boiler] for cands in per_page]
    idx = index_ids(pages[:INDEX_PAGES])
    # The index is usable only if a good share of pages carry one of its entries in large type.
    hits = sum(any(c.token in idx and c.height >= MIN_SHEET_GLYPH for c in cands) for cands in pages)
    allowed = set(idx) if idx and hits >= 0.5 * n_pages else None
    refs: list[SheetRef] = []
    for i, cands in enumerate(pages):
        label = labels[i] if i < len(labels) else None
        if allowed is None and label:
            number, method = label, "sheet_label"
        else:
            expected = idx[i] if allowed and i < len(idx) else None
            number, method = pick(cands, allowed, expected)
            if number is None and label:
                number, method = label, "sheet_label"
        discipline = discipline_for(number, prefix_overrides) if number else None
        refs.append(SheetRef(i + 1, number, discipline, method))
    return refs


def identify_sheets(path: Path, prefix_overrides: dict[str, str] | None = None) -> list[SheetRef]:
    pdf = pdfium.PdfDocument(str(path))
    try:
        per_page = [candidates(pdf[i]) for i in range(len(pdf))]
        labels = [sheet_label(pdf[i]) for i in range(len(pdf))]
    finally:
        pdf.close()
    return resolve(per_page, labels, prefix_overrides)
