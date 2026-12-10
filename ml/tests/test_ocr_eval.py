import pytest
from PIL import Image, ImageDraw

from plumbline.docs.ocr_eval import cer, degrade, identifier_recall, normalize, word_f1
from plumbline.docs.pdf import MIN_TEXT_LAYER_SCORE, text_layer_score


def test_normalize_unifies_quotes_dashes_and_space():
    assert normalize("100’  minimum –\nlength") == "100' minimum - length"  # noqa: RUF001


def test_cer_and_word_f1():
    assert cer("SECTION 09 91 23", "SECTION 09 91 23") == 0
    assert cer("abcd", "abce") == pytest.approx(0.25)
    # Reading order changes CER but not word F1.
    assert word_f1("alpha beta gamma", "gamma alpha beta") == 1
    assert cer("alpha beta gamma", "gamma alpha beta") > 0
    assert word_f1("alpha beta", "") == 0


def test_identifier_recall():
    ref = "See Section 03 30 00 and sheet C6.1; also 057316."
    assert identifier_recall(ref, "see section 03 30 00 and C6.1") == (2, 3)


def test_degrade_is_deterministic_and_scan_like():
    img = Image.new("L", (400, 300), 255)
    ImageDraw.Draw(img).text((20, 100), "SECTION 09 91 23", fill=0, font_size=30)
    a, b = degrade(img, 7), degrade(img, 7)
    assert a.tobytes() == b.tobytes()
    assert a.tobytes() != degrade(img, 8).tobytes()
    assert a.mode == "L"


def test_text_layer_score_flags_broken_font_mappings():
    junk = "2&($1&,7<)%5(029$/ 3LSH&XOYHUW,QVWDOODWLRQ FRQWDLQVWKHIROORZLQJ"
    real = "Provide blinds at all the welcome center windows, per Section 09 91 23, and sheet E6.1."
    assert text_layer_score(junk) < MIN_TEXT_LAYER_SCORE
    assert text_layer_score(real) > 0.8
