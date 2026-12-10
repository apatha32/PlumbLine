"""Spec book segmentation by MasterFormat section number.

Project manuals print a running header or footer on each page of a technical section, in one of a few
shapes we see in our sources::

    SECTIONAL DOORS - 083613 - 6     (dashes vary: hyphen, en dash or em dash)
    PREFABRICATED RESTROOM 133470 - 9
    CAST-IN-PLACE CONCRETE - 03 30 00 - 7

That gives the section number and the page within the section for every page that has one. Runs of
pages with the same number become a section; short gaps inside a run (figures, blank pages) are filled.
Pages outside any section (bid forms, permits, reports) stay unsectioned.

Titles are taken from the document itself, never from the MasterFormat list (CSI's copyrighted titles;
see the plan, section 2). The table of contents, when the book has one, is parsed as an independent check.
"""

from __future__ import annotations

import re
from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass

NUM = r"(\d{2}\s?\d{2}\s?\d{2}(?:\.\d{1,2})?)"
DASH = r"\s*[-\u2013\u2014]\s*"
RUNNING_HEAD = re.compile(
    rf"^(?:(?P<title>.*?[A-Za-z].*?)(?:{DASH}|\s+))?(?P<num>{NUM[1:-1]}){DASH}(?P<pg>\d{{1,3}})\s*$"
)
SECTION_START = re.compile(rf"\bSECTION\s+(?P<num>{NUM[1:-1]})\b(?:{DASH}(?P<title>.+))?", re.IGNORECASE)
CAPS_TAIL = re.compile(r"([A-Z][A-Z0-9 ,&/()\-]{3,})$")  # "HVAC Renovation & Re-Roof DUCT ACCESSORIES"
TOC_LINE = re.compile(
    rf"^\s*(?:Section\s+)?(?P<num>{NUM[1:-1]})(?:{DASH}|\s+)(?P<title>[A-Za-z][^.]*?)"
    rf"(?:\s*\.{{2,}}\s*|\s+)?(?:(?P<pages>\d+)\s*pages?)?\s*$",
    re.IGNORECASE,
)
TOC_MIN_LINES = 3  # a page with this many TOC-shaped lines is a contents page
HEAD_LINES = 6
FOOT_LINES = 4
MAX_GAP = 2  # unnumbered pages inside a section run that are filled in


@dataclass(frozen=True)
class PageMark:
    page_no: int
    number: str | None
    title: str | None
    page_in_section: int | None
    heading_number: str | None = None  # number in a "SECTION 23 05 93" heading on this page, if any


@dataclass(frozen=True)
class TocEntry:
    title: str
    pages: int | None  # page count the contents page promises, when it gives one


@dataclass(frozen=True)
class SpecSection:
    csi_number: str  # "08 36 13" or "08 36 13.01"
    division: str  # "08"
    title: str | None
    page_start: int
    page_end: int
    marked_pages: int  # pages whose own header/footer carried the number
    issues: tuple[str, ...] = ()  # document inconsistencies found while segmenting


def normalize_number(raw: str) -> str | None:
    digits, _, suffix = raw.replace(" ", "").partition(".")
    if len(digits) != 6 or not digits.isdigit():
        return None
    if int(digits[:2]) > 49:  # MasterFormat divisions run 00-49
        return None
    number = f"{digits[:2]} {digits[2:4]} {digits[4:]}"
    return f"{number}.{suffix.zfill(2)}" if suffix else number


def clean_title(raw: str | None) -> str | None:
    if not raw:
        return None
    title = re.sub(r"\s+", " ", raw).strip(" -\u2013\u2014:")
    title = re.sub(r"^SECTION\s+", "", title, flags=re.IGNORECASE)
    return title or None


def _header_title(lines: list[str]) -> tuple[str | None, str | None]:
    """Layout where line 1 ends "SECTION 07 54 19" and line 2 ends with the title in capitals."""
    for k, line in enumerate(lines[:HEAD_LINES]):
        if (m := SECTION_START.search(line)) and (number := normalize_number(m.group("num"))):
            title = clean_title(m.group("title"))
            if not title and k + 1 < len(lines) and (t := CAPS_TAIL.search(lines[k + 1])):
                title = clean_title(t.group(1))
            return number, title
    return None, None


def mark_page(page_no: int, text: str) -> PageMark:
    lines = [line.strip() for line in text.replace("\r", "\n").split("\n") if line.strip()]
    head_number, head_title = _header_title(lines)
    for line in lines[:HEAD_LINES] + lines[-FOOT_LINES:]:
        if m := RUNNING_HEAD.match(line):
            number = normalize_number(m.group("num"))
            if number:
                title = clean_title(m.group("title")) or (head_title if head_number == number else None)
                return PageMark(page_no, number, title, int(m.group("pg")), head_number)
    if head_number:
        return PageMark(page_no, head_number, head_title, None, head_number)
    return PageMark(page_no, None, None, None)


def is_toc_page(text: str) -> bool:
    lines = text.replace("\r", "\n").split("\n")
    return sum(bool(TOC_LINE.match(line)) for line in lines) >= TOC_MIN_LINES


def mark_pages(pages: Sequence[tuple[int, str]]) -> list[PageMark]:
    """Mark every page; contents pages are skipped so their lists are not read as running heads."""
    return [PageMark(n, None, None, None) if is_toc_page(t) else mark_page(n, t) for n, t in pages]


def plausible(section: SpecSection, toc: dict[str, TocEntry]) -> bool:
    """Drop one-off matches such as lab codes ("NVLAP Lab Code 101920-0"). A real section either repeats
    its running head, is listed in the contents, or opens with an all-caps title on its page 1."""
    if section.csi_number in toc:
        return True
    if not section.title:  # untitled and not in the contents: a number inside a report or table
        return False
    return section.marked_pages >= 2 or section.title.isupper()


def segment(marks: Sequence[PageMark], toc: dict[str, TocEntry] | None = None) -> list[SpecSection]:
    """Group page marks into sections. ``marks`` must be in page order."""
    filled: list[str | None] = [m.number for m in marks]
    # Fill short unnumbered gaps between two pages of the same section.
    last_idx: dict[str, int] = {}
    for i, number in enumerate(filled):
        if number is None:
            continue
        j = last_idx.get(number)
        if j is not None and 1 < i - j <= MAX_GAP + 1 and all(n is None for n in filled[j + 1 : i]):
            for k in range(j + 1, i):
                filled[k] = number
        last_idx[number] = i

    sections: list[SpecSection] = []
    i = 0
    while i < len(marks):
        number = filled[i]
        if number is None:
            i += 1
            continue
        j = i
        while j + 1 < len(marks) and filled[j + 1] == number:
            j += 1
        run = marks[i : j + 1]
        titles = Counter(m.title for m in run if m.title and m.number == number)
        issues: list[str] = []
        headings = {m.heading_number for m in run if m.heading_number and m.heading_number != number}
        if toc and number not in toc and len(headings) == 1 and (heading := headings.pop()) in toc:
            # The running head disagrees with the section's own heading, and the contents side with the
            # heading: a typo in the running head (seen: "220593" heads on SECTION 23 05 93).
            issues.append(f"running head says {number}; heading and contents say {heading}")
            number = heading
        sections.append(
            SpecSection(
                csi_number=number,
                division=number[:2],
                title=titles.most_common(1)[0][0] if titles else None,
                page_start=run[0].page_no,
                page_end=run[-1].page_no,
                marked_pages=sum(m.number in (number, filled[i]) for m in run),
                issues=tuple(issues),
            )
        )
        i = j + 1
    return [sec for sec in sections if plausible(sec, toc or {})]


def table_of_contents(pages: Sequence[tuple[int, str]], max_pages: int = 40) -> dict[str, TocEntry]:
    """Section numbers, titles and page counts listed on the book's contents pages."""
    toc: dict[str, TocEntry] = {}
    for _, text in pages[:max_pages]:
        if not is_toc_page(text):
            continue
        for line in text.replace("\r", "\n").split("\n"):
            if m := TOC_LINE.match(line):
                number = normalize_number(m.group("num"))
                if number and number not in toc:
                    count = int(m.group("pages")) if m.group("pages") else None
                    toc[number] = TocEntry(clean_title(m.group("title")) or "", count)
    return toc
