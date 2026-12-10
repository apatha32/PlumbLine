import shutil

import pytest
from PIL import Image, ImageDraw

from plumbline.docs.ocr import OcrResult, TesseractEngine, _parse_tsv
from plumbline.docs.pdf import extract_pages, ink_fraction


def make_pdf(path, pages):
    pages[0].save(path, save_all=True, append_images=pages[1:], resolution=72)


def text_image(text="SECTION 09 91 23 PAINTING"):
    img = Image.new("L", (612, 792), 255)
    draw = ImageDraw.Draw(img)
    for row in range(20):
        draw.text((60, 60 + row * 30), text, fill=0)
    return img


class FakeOcr:
    name = "fake"

    def ocr(self, image):
        return OcrResult("recognized", 0.9, "fake")


def test_ink_fraction():
    assert ink_fraction(Image.new("L", (100, 100), 255)) == 0
    assert ink_fraction(text_image()) > 0.002


def test_image_only_pages(tmp_path):
    pdf = tmp_path / "scan.pdf"
    make_pdf(pdf, [Image.new("L", (612, 792), 255), text_image()])
    pending = list(extract_pages(pdf))
    assert [p.method for p in pending] == ["blank", "ocr_pending"]
    done = list(extract_pages(pdf, FakeOcr()))
    assert (done[1].method, done[1].text, done[1].ocr_engine) == ("ocr", "recognized", "fake")


def test_parse_tsv():
    tsv = (
        "level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext\n"
        "5\t1\t1\t1\t1\t1\t0\t0\t1\t1\t96\tSECTION\n"
        "5\t1\t1\t1\t1\t2\t0\t0\t1\t1\t90\t09\n"
        "5\t1\t1\t1\t2\t1\t0\t0\t1\t1\t-1\t \n"
        "5\t1\t1\t1\t2\t2\t0\t0\t1\t1\t80\tPAINTING\n"
    )
    result = _parse_tsv(tsv, "t")
    assert result.text == "SECTION 09\nPAINTING"
    assert result.confidence == pytest.approx((0.96 + 0.90 + 0.80) / 3)


@pytest.mark.skipif(shutil.which("tesseract") is None, reason="tesseract not installed")
def test_tesseract_reads_a_rendered_page():
    img = Image.new("L", (1200, 300), 255)
    ImageDraw.Draw(img).text((40, 100), "SECTION 09 91 23", fill=0, font_size=60)
    assert "09 91 23" in TesseractEngine().ocr(img).text
