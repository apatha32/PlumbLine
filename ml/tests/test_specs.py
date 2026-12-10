from plumbline.docs.specs import (
    PageMark,
    SpecSection,
    TocEntry,
    mark_page,
    mark_pages,
    normalize_number,
    plausible,
    segment,
    table_of_contents,
)

HEAD = "SOME STATE PARK\nVISITOR CENTER RENOVATION\n{line}\nbody text\nmore body\n"


def test_normalize_number():
    assert normalize_number("083613") == "08 36 13"
    assert normalize_number("08 36 13") == "08 36 13"
    assert normalize_number("230593.1") == "23 05 93.01"
    assert normalize_number("991234") is None  # no division 99
    assert normalize_number("12345") is None


def test_running_head_variants():
    for line, title in [
        ("SECTIONAL DOORS – 083613 - 6", "SECTIONAL DOORS"),
        ("PREFABRICATED RESTROOM 133470 – 9", "PREFABRICATED RESTROOM"),
        ("CAST-IN-PLACE CONCRETE - 03 30 00 - 7", "CAST-IN-PLACE CONCRETE"),
    ]:
        mark = mark_page(4, HEAD.format(line=line))
        assert mark.number is not None
        assert mark.title == title
        assert mark.page_in_section in (6, 9, 7)


def test_footer_and_split_header_layout():
    # Ginkgo layout: "SECTION 07 54 19" ends line 1, the title ends line 2, the page number stands alone.
    text = (
        "Ginkgo Interpretive Center SECTION 07 54 19\n"
        "HVAC Renovation & Re-Roof POLYVINYL CHLORIDE ROOFING\n"
        "07 54 19 - 3\nPART 1 GENERAL\n"
    )
    mark = mark_page(170, text)
    assert (mark.number, mark.title, mark.page_in_section) == ("07 54 19", "POLYVINYL CHLORIDE ROOFING", 3)


def test_unnumbered_page():
    assert mark_page(1, "INVITATION TO BID\nPUBLIC WORKS\nPROJECT NUMBER\n").number is None


def _marks(spec):
    return [PageMark(i + 1, n, t, None) for i, (n, t) in enumerate(spec)]


def test_segment_fills_short_gaps_and_splits_sections():
    marks = _marks(
        [
            (None, None),
            ("09 91 23", "PAINTING"),
            (None, None),  # a figure page inside the section
            ("09 91 23", "PAINTING"),
            ("09 51 13", "ACOUSTICAL PANEL CEILINGS"),
            ("09 51 13", "ACOUSTICAL PANEL CEILINGS"),
        ]
    )
    sections = segment(marks)
    assert [(s.csi_number, s.page_start, s.page_end, s.division) for s in sections] == [
        ("09 91 23", 2, 4, "09"),
        ("09 51 13", 5, 6, "09"),
    ]


def test_long_gaps_are_not_filled():
    marks = _marks([("09 91 23", "PAINTING")] + [(None, None)] * 5 + [("09 91 23", "PAINTING")])
    assert len(segment(marks)) == 2


def test_lab_codes_are_not_sections():
    lab = SpecSection("10 19 20", "10", "NVLAP Lab Code", 98, 98, 1)
    untitled = SpecSection("03 26 24", "03", None, 457, 458, 2)
    real = SpecSection("08 00 00", "08", "DOOR SCHEDULE", 660, 660, 1)
    assert not plausible(lab, {})
    assert not plausible(untitled, {})
    assert plausible(real, {})
    assert plausible(untitled, {"03 26 24": TocEntry("Something", None)})


def test_heading_overrides_typo_in_running_head():
    toc = {"23 05 93": TocEntry("Testing, Adjusting, and Balancing", 12)}
    marks = [
        PageMark(1, "22 05 93", "TAB", 1, heading_number="23 05 93"),
        PageMark(2, "22 05 93", "TAB", 2),
    ]
    (section,) = segment(marks, toc)
    assert section.csi_number == "23 05 93"
    assert section.issues and "22 05 93" in section.issues[0]


TOC_PAGE = """PROJECT
TABLE OF CONTENTS - 2
Section 033000 – Cast-In-Place Concrete ............................. 10 pages
Section 051200 – Structural Steel Framing ........................... 5 pages
Section 33 42 11 Stormwater Gravity Piping....................................2 pages
"""


def test_table_of_contents_and_toc_pages_are_not_marked():
    toc = table_of_contents([(1, "cover"), (2, TOC_PAGE)])
    assert toc["03 30 00"] == TocEntry("Cast-In-Place Concrete", 10)
    assert toc["05 12 00"].pages == 5
    assert toc["33 42 11"] == TocEntry("Stormwater Gravity Piping", 2)
    assert all(m.number is None for m in mark_pages([(2, TOC_PAGE)]))
