from plumbline.data.addenda import find_refs, parse_addendum

QA_NUMBERED_MARKS = """ADDENDUM NO. 1
10. Questions and Answers:
Q1: The HVAC unit return air grille is partially covered by a display panel; is that to be revised?
A1: See addendum for any revisions that are to be made.
Q2: How is the piping to be capped where existing hydronic baseboard is demo'd?
A2: Cut pipes close to floor as possible and install pipe cap.
11. Attachments: Pre-Bid Meeting sign-in sheet, 3 pages.
"""


def test_q_a_markers_and_block_end():
    qs = parse_addendum([QA_NUMBERED_MARKS])
    assert [(q.number, q.page_no) for q in qs] == [(1, 1), (2, 1)]
    assert qs[1].answer == "Cut pipes close to floor as possible and install pipe cap."


def test_numbered_with_response_after_download_notice():
    page1 = """III. CLARIFICATIONS
Below are responses to bidder questions received.
THIS DOCUMENT AND ATTACHMENT(S) ARE AVAILABLE FOR DOWNLOAD AT
https://example.org/portal
"""
    page2 = """Project Name 09/03/2025
Addendum No. 4 Page 2 of 2
1. Are blinds installed on all windows in the admin, welcome center, and shop buildings?
a. Response: Provide blinds at all the welcome center windows.
2. Section 03 3353 Miscellaneous Site Concrete lists a requirement that can't be met.
a. Response: It is not necessary for the plant(s) to be members of NRMCA.
Attachments:
Section 33100-Water Utilities (6 pages)
"""
    qs = parse_addendum([page1, page2])
    assert len(qs) == 2  # the numbered "Section 03 3353" question is a question, not a block end
    assert qs[1].spec_refs == ["03 33 53"]


def test_ans_format_with_running_heads_and_attached_drawing():
    head = "QUESTIONS AND ANSWERS\nSW-C1831 Anderson Lake State Park - New Day Use\n"
    p1 = (
        head
        + "Questions\n1. Refer to a typical road section on sheet #8, what is the thickness\n"
        + "of CSTC?\nAns: Refer to Addendum 02\n"
    )
    p2 = (
        head
        + "2. Plan sheet TR 30 (Sheet 46) shows 2x6 PT rails but Specification 133700 calls\n"
        + "for Hem Fir.\nAns: The specifications govern.\n"
    )
    drawing = "APP. INT. DATE " + "TITLE BLOCK TEXT " * 30
    qs = parse_addendum([p1, p2, drawing])
    assert [q.answer for q in qs] == ["Refer to Addendum 02", "The specifications govern."]
    assert "Anderson Lake" not in qs[1].question  # running head stripped
    assert qs[1].spec_refs == ["13 37 00"]
    assert qs[1].sheet_number_refs == [46]


def test_bare_markers_stop_at_attached_spec_section():
    p1 = """7. QUESTIONS & ANSWERS
Q: Can you confirm the size of cable wire that is wanted on the railings?
A: Detail 2 on sheet C6.1 calls for SST CABLE, SEE SPEC SECTION 057316.
1. Size: 3/16-inch diameter.
"""
    p2 = """SUN LAKES STATE PARK
NON-STRUCTURAL METAL FRAMING - 099216 - 1
SECTION 09 22 16 - NON-STRUCTURAL METAL FRAMING
A. This Section includes non-load-bearing steel framing members.
"""
    (q,) = parse_addendum([p1, p2])
    assert q.answer.endswith("3/16-inch diameter.")
    assert q.spec_refs == ["05 73 16"]
    assert q.sheet_refs == ["C6.1"]


def test_no_block_no_questions():
    assert parse_addendum(["A. This Section includes framing.\nQ. Make wiring connections."]) == []


def test_find_refs():
    specs, sheets, numbers = find_refs("Per Section 31 62 16 and sheet C2.1; see EA2.1 and Sheet 51.")
    assert specs == ["31 62 16"]
    assert sheets == ["C2.1", "EA2.1"]
    assert numbers == [51]
