"""Page images for the viewer (ADR-035): geometry, PII boxes, highlight spans and redaction."""

import pypdfium2 as pdfium
import pytest
from PIL import Image

from plumbline.data.page_images import (
    Word,
    clamp,
    heading_span,
    ocr_pii_boxes,
    pdf_rect_to_fraction,
    pii_spans,
    question_span,
    redact,
    render_page,
    to_display,
    union_by_line,
    word_occurrences,
)

BOX = (0.1, 0.2, 0.3, 0.25)  # x0, y0, x1, y1 as page fractions, top-left origin


def approx(box):
    return pytest.approx(box, abs=1e-9)


def test_rotation_zero_is_identity():
    assert to_display(BOX, 0) == BOX


def test_rotation_90_moves_the_top_left_to_the_top_right():
    # A clockwise quarter turn: the unrotated page's left edge becomes the displayed top edge.
    assert to_display(BOX, 90) == approx((0.75, 0.1, 0.8, 0.3))


@pytest.mark.parametrize("rotation", [90, 180, 270])
def test_rotations_compose_back_to_the_start(rotation):
    box = BOX
    for _ in range(4):  # four turns of any quarter multiple are a full circle
        box = to_display(box, rotation)
    assert box == approx(BOX)


def test_90_then_270_is_identity():
    assert to_display(to_display(BOX, 90), 270) == approx(BOX)


@pytest.mark.parametrize("rotation", [0, 90, 180, 270])
def test_rotated_boxes_stay_well_formed(rotation):
    x0, y0, x1, y1 = to_display(BOX, rotation)
    assert 0 <= x0 < x1 <= 1 and 0 <= y0 < y1 <= 1


def test_pdf_rect_flips_to_a_top_left_origin():
    # A letter page; a rect 72pt in from the left and 72pt down from the top.
    crop = (0, 0, 612, 792)
    assert pdf_rect_to_fraction((72, 792 - 144, 144, 792 - 72), crop) == approx(
        (72 / 612, 72 / 792, 144 / 612, 144 / 792)
    )


def test_pdf_rect_respects_an_offset_crop_box():
    assert pdf_rect_to_fraction((110, 110, 210, 210), (10, 10, 410, 410)) == approx((0.25, 0.5, 0.5, 0.75))


def test_union_by_line_merges_characters_on_one_line_only():
    line1 = [(0.10, 0.10, 0.12, 0.12), (0.12, 0.101, 0.14, 0.121), (0.14, 0.10, 0.16, 0.12)]
    line2 = [(0.10, 0.20, 0.12, 0.22)]
    empty = [(0.5, 0.5, 0.5, 0.6)]  # zero width: dropped
    assert union_by_line(line1 + line2 + empty) == [(0.10, 0.10, 0.16, 0.121), (0.10, 0.20, 0.12, 0.22)]


def test_clamp_pads_inside_the_page():
    assert clamp((0.0, 0.5, 0.99, 0.6), pad=0.02) == approx((0.0, 0.48, 1.0, 0.62))


def test_pii_spans_cover_email_and_phone_without_double_counting():
    text = "Contact pm@example.org or 360-555-0142 for access."
    spans = pii_spans(text)
    assert [text[s:e] for s, e in spans] == ["pm@example.org", "360-555-0142"]


def word(text, x0, line=(1, 1, 1, 1)):
    return Word(text, line, (x0, 0.1, x0 + 0.05, 0.12))


def test_ocr_pii_boxes_counts_matches_and_boxes_only_their_words():
    words = [
        word("Call", 0.1),
        word("360-555-0142", 0.2),
        word("today", 0.3),
        word("Bid", 0.1, line=(1, 1, 2, 1)),
    ]
    count, boxes = ocr_pii_boxes(words)
    assert count == 1
    assert boxes == [(0.2, 0.1, 0.25, 0.12)]


def test_ocr_pii_boxes_with_nothing_to_find():
    assert ocr_pii_boxes([word("STEEL", 0.1), word("PILES", 0.2)]) == (0, [])


PAGE = "PROJECT MANUAL\nSECTION 31 62 16 - STEEL PILES\nPART 1 GENERAL\nSteel Piles - 316216 - 1"


def test_heading_span_prefers_the_printed_section_line():
    span = heading_span(PAGE, "31 62 16")
    assert span
    assert PAGE[span[0] : span[1]] == "SECTION 31 62 16 - STEEL PILES"


def test_heading_span_falls_back_to_the_footer_number():
    page = "PART 2 PRODUCTS\nSteel Piles - 316216 - 4"
    span = heading_span(page, "31 62 16")
    assert span
    assert page[span[0] : span[1]] == "Steel Piles - 316216 - 4"


def test_heading_span_does_not_match_inside_a_longer_number():
    assert heading_span("Refer to 1316216 for details", "31 62 16") is None


QUESTION = "Are there any bore logs or a geotechnical report for this project that can be shared?"


def test_question_span_tolerates_line_breaks():
    page = (
        "Q11. Are there any bore logs or a\ngeotechnical report for this project that can\nbe shared?\nA11."
    )
    span = question_span(page, QUESTION)
    assert span
    found = page[span[0] : span[1]]
    assert found.startswith("Are there any bore logs") and found.endswith("be shared?")


def test_question_span_runs_to_the_page_end_when_the_question_continues_overleaf():
    page = "Q11. Are there any bore logs or a geotechnical report for this"
    assert question_span(page, QUESTION) == (5, len(page))


def test_question_span_skips_very_short_questions():
    assert question_span("Q1. Why?", "Why?") is None


def test_word_occurrences_match_whole_sheet_numbers():
    text = "See A2.01 and A2.011; also XA2.01 and A2.01."
    assert [text[s:e] for s, e in word_occurrences(text, "A2.01")] == ["A2.01", "A2.01"]


def test_redact_paints_the_box_black():
    image = redact(Image.new("L", (100, 100), 255), [(0.2, 0.2, 0.4, 0.4)])
    assert image.getpixel((30, 30)) == 0
    assert image.getpixel((80, 80)) == 255


def pdf_page(tmp_path, image):
    path = tmp_path / "p.pdf"
    image.save(path, resolution=72)
    return pdfium.PdfDocument(path)


def test_render_keeps_grayscale_pages_gray_and_sized_to_the_long_edge(tmp_path):
    doc = pdf_page(tmp_path, Image.new("RGB", (612, 792), "white"))
    out = render_page(doc[0], 400)
    assert out.mode == "L" and max(out.size) == 400
    doc.close()


def test_render_keeps_colour_when_the_page_has_it(tmp_path):
    doc = pdf_page(tmp_path, Image.new("RGB", (612, 792), (200, 40, 40)))
    assert render_page(doc[0], 400).mode == "RGB"
    doc.close()
