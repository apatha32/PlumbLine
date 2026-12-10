"""Bidder questions and owner answers from addenda: the real question/answer pairs in our sources.

Addenda carry questions bidders asked about the bid documents and the owner's answers. They are real
questions about real spec sections and sheets, so they are the main real data for trade routing and
retrieval evaluation (plan §2). They are *bid-phase*: they have no construction dates and say nothing
about time-to-close.

Formats seen in our sources::

    Q1: ...  /  A1: ...                      (numbered Q/A markers)
    Q: ...   /  A: ...                       (bare Q/A markers)
    1. ...   /  a. Response: ...             (numbered questions, lettered responses)
    1. ...   /  Ans: ...                     (numbered questions, "Ans:" answers)

Parsing happens only inside a Q&A block, which opens at a heading ("QUESTIONS AND ANSWERS",
"Questions & Answers", "CLARIFICATIONS ... responses to bidder questions") and closes at a line that
ends it ("Attachments:", "END OF ADDENDUM", a revised spec section, an attached drawing) or at a page
that does not continue it, once at least one answer has been read. Outside a block, "A." is a spec
paragraph, not an answer.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from plumbline.docs.specs import RUNNING_HEAD

BLOCK_START = re.compile(
    r"^\s*(?:\d{1,2}\.\s*|[IVX]+\.\s*)?(?:QUESTIONS?\s*(?:&|AND)\s*ANSWERS?|CLARIFICATIONS)\b[:\s]*$",
    re.IGNORECASE,
)
BLOCK_END = re.compile(
    r"^\s*(?:\d{1,2}\.\s*)?(?:Attachments?\s*:|END OF ADDENDUM|THIS DOCUMENT AND ATTACHMENT)", re.IGNORECASE
)
# A revised spec section attached after the Q&A: its "SECTION 09 92 16" heading (capitals, at line start).
SECTION_HEADING = re.compile(r"^\s*SECTION\s+\d{2}\s?\d{2}\s?\d{2}\b")
PAGE_HEAD_LINES = 6  # a page that continues a Q&A block shows a heading or a marker within its first lines
Q_MARK = re.compile(r"^\s*Q(?P<n>\d{1,3})?\s*[:.)]\s*(?P<rest>.*)$")
A_MARK = re.compile(
    r"^\s*(?:A(?P<n>\d{1,3})?\s*[:)]|Ans(?:wer)?\s*[:.]|(?:[a-z]\.\s*)?Response\s*:)\s*(?P<rest>.*)$"
)
MAX_LINE = 300  # drawing sheets attached to an addendum come through as one very long text line
NUMBERED_Q = re.compile(r"^\s*(?P<n>\d{1,3})\.\s+(?P<rest>\S.*)$")
PAGE_MARK = re.compile(r"^--- page (?P<n>\d+)$")
# Running heads repeated on every page of a Q&A attachment; dropped while parsing.
NOISE = re.compile(
    r"^\s*(?:QUESTIONS?\s*(?:&|AND)\s*ANSWERS?|Questions|Addendum No\.\s*\d+\s+Page\s+\d+\s+of\s+\d+"
    r"|Below are responses to bidder questions received\.?)\s*$",
    re.IGNORECASE,
)

SPEC_REF = re.compile(
    r"\b(?:Section|Specification|Specifications|Spec\.?)\s+(?P<num>\d{2}\s?\d{2}\s?\d{2}|\d{2}\s?\d{4}|\d{6})\b",
    re.IGNORECASE,
)
SHEET_REF = re.compile(
    r"\b(?:sheets?|drawing sheets?|plan sheets?|on|see|per)\s+#?"
    r"(?P<id>[A-Z]{1,3}\s?-?\d{1,3}(?:\.\d{1,2})?)\b"
    r"|\b(?P<id2>[A-Z]{1,2}\d{1,2}\.\d{1,2})\b"
)
SHEET_NO_REF = re.compile(r"\b[Ss]heets?\s*#?\s*(?P<n>\d{1,3})\b")


@dataclass
class BidQuestion:
    number: int  # position in the addendum's Q&A block, 1-based
    question: str
    answer: str
    page_no: int  # page of the addendum where the question starts
    spec_refs: list[str] = field(default_factory=list)  # "31 62 16"
    sheet_refs: list[str] = field(default_factory=list)  # "C2.1", "TR30"
    sheet_number_refs: list[int] = field(default_factory=list)  # "Sheet 51" (sequential sheet numbers)


def _clean(parts: list[str]) -> str:
    text = " ".join(p.strip() for p in parts if p.strip())
    text = text.replace("￾", "").replace("­", "")
    text = re.sub(r"(\w)- (\w)", r"\1\2", text)  # re-join words hyphenated across lines
    return re.sub(r"\s+", " ", text).strip()


def _normalize_section(raw: str) -> str | None:
    digits = re.sub(r"\D", "", raw)
    if len(digits) != 6 or int(digits[:2]) > 49:
        return None
    return f"{digits[:2]} {digits[2:4]} {digits[4:]}"


def find_refs(text: str) -> tuple[list[str], list[str], list[int]]:
    specs = [s for m in SPEC_REF.finditer(text) if (s := _normalize_section(m.group("num")))]
    sheets = []
    for m in SHEET_REF.finditer(text):
        token = (m.group("id") or m.group("id2") or "").replace(" ", "").replace("-", "")
        if token and re.search(r"[A-Z]", token) and re.search(r"\d", token) and not token.startswith("Q"):
            sheets.append(token)
    numbers = [int(m.group("n")) for m in SHEET_NO_REF.finditer(text)]
    dedup = lambda xs: list(dict.fromkeys(xs))  # noqa: E731 - keep first-seen order
    return dedup(specs), dedup(sheets), dedup(numbers)


def _continues(page_lines: list[str]) -> bool:
    head = [line for line in page_lines if line.strip()][:PAGE_HEAD_LINES]
    markers = (BLOCK_START, Q_MARK, A_MARK, NUMBERED_Q)
    return any(m.match(x) for x in head for m in markers)


def _blocks(pages: list[list[str]]) -> list[list[tuple[int, str]]]:
    blocks: list[list[tuple[int, str]]] = []
    current: list[tuple[int, str]] | None = None

    def close() -> None:
        nonlocal current
        if current is not None:
            blocks.append(current)
        current = None

    for page_no, page_lines in enumerate(pages, start=1):
        if current is not None and any(A_MARK.match(t) for _, t in current) and not _continues(page_lines):
            close()  # the block ended with the previous page (next page: a drawing, a spec section)
        for line in page_lines:
            if BLOCK_START.match(line):
                if current is None:
                    current = []
                continue  # a repeated heading on the next page continues the same block
            if current is None:
                continue
            ends = (
                BLOCK_END.match(line)
                or SECTION_HEADING.match(line)
                or RUNNING_HEAD.match(line.strip())
                or len(line) > MAX_LINE
            )
            if ends:
                # A notice between the heading and the first question ("THIS DOCUMENT ... AVAILABLE FOR
                # DOWNLOAD") must not close an empty block; it closes only once an answer has been seen.
                if any(A_MARK.match(t) for _, t in current):
                    close()
                continue
            current.append((page_no, line))
    close()
    return blocks


def _parse_block(block: list[tuple[int, str]]) -> list[BidQuestion]:
    lines = [(p, line) for p, line in block if line.strip() and not NOISE.match(line)]
    uses_q_marks = any(Q_MARK.match(line) for _, line in lines)
    out: list[BidQuestion] = []
    q_parts: list[str] = []
    a_parts: list[str] = []
    q_page = 0
    state = "seek"

    def flush() -> None:
        if q_parts and a_parts:
            question, answer = _clean(q_parts), _clean(a_parts)
            specs, sheets, numbers = find_refs(f"{question} {answer}")
            out.append(BidQuestion(len(out) + 1, question, answer, q_page, specs, sheets, numbers))

    for page, line in lines:
        q = Q_MARK.match(line) if uses_q_marks else None
        nq = NUMBERED_Q.match(line) if not uses_q_marks else None
        a = A_MARK.match(line)
        if q or (nq and state in ("seek", "answer")):
            flush()
            q_parts, a_parts, q_page, state = [(q or nq).group("rest")], [], page, "question"  # type: ignore[union-attr]
        elif a and state == "question":
            a_parts, state = [a.group("rest")], "answer"
        elif state == "question":
            q_parts.append(line)
        elif state == "answer":
            a_parts.append(line)
    flush()
    return out


PAGE_NO_LINE = re.compile(r"^\s*Page\s+\d+(?:\s+of\s+\d+)?\s*$", re.IGNORECASE)


def strip_running_lines(pages: list[list[str]], edge: int = 4) -> list[list[str]]:
    """Drop running heads and feet: lines that recur in the top or bottom ``edge`` lines of two or more
    pages ("Dry Falls - Sun Lakes State Park Visitor Center Renovation", "Design West Architects"), and
    bare page numbers. Block headings are kept so a repeated "QUESTIONS AND ANSWERS" still reads as one
    block."""
    seen: dict[str, int] = {}
    for lines in pages:
        body = [x.strip() for x in lines if x.strip()]
        for x in set(body[:edge] + body[-edge:]):
            seen[x] = seen.get(x, 0) + 1
    running = {x for x, n in seen.items() if n >= 2 and not BLOCK_START.match(x)}
    return [[x for x in lines if x.strip() not in running and not PAGE_NO_LINE.match(x)] for lines in pages]


def parse_addendum(pages: list[str]) -> list[BidQuestion]:
    """Questions and answers from an addendum, given the text of each page in order."""
    split = strip_running_lines([text.replace("\r", "\n").split("\n") for text in pages])
    questions: list[BidQuestion] = []
    for block in _blocks(split):
        for q in _parse_block(block):
            q.number = len(questions) + 1
            questions.append(q)
    return questions
