"""Page text from PDFs: the text layer first, OCR only for pages that have none (plan M1, ADR-015, ADR-029).

Every page records where its text came from (``text_layer``, ``ocr``, or ``blank``) so later stages and
the data-quality report can tell a clean digital page from an OCR guess.
"""

from __future__ import annotations

import re
from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path

import pypdfium2 as pdfium
from PIL import Image

from plumbline.docs.ocr import OcrEngine

MIN_TEXT_CHARS = 30  # fewer characters than this and the page is treated as having no text layer
BLANK_INK_FRACTION = 0.002  # below this share of dark pixels a rendered page counts as blank
OCR_DPI = 300
# Share of tokens that look like words or numbers. A broken font mapping yields a text layer of junk
# ("2&($1&,7<)%5(029$/"), which scores ~0.09 in our corpus; the lowest real page (a drawing full of
# codes) scores 0.31. All-caps tokens count only up to 15 letters: shifted junk is often one long
# capitalised run ("FRQWDLQVWKHIROORZLQJ"). Below this the text layer is ignored and the page goes to OCR.
MIN_TEXT_LAYER_SCORE = 0.2
_WORDLIKE = re.compile(
    r"^(?:[A-Za-z][a-z]+|[A-Z]{2,15}|[A-Za-z]|\d+(?:[.,/:-]\d+)*%?|[A-Z][a-z]*\.?)[.,;:)!?'\"]*$"
)


@dataclass(frozen=True)
class PageText:
    page_no: int  # 1-based, as printed in citations
    text: str
    method: str  # text_layer | ocr | blank
    ocr_engine: str | None = None
    ocr_confidence: float | None = None
    rotation: int = 0  # page rotation flag in the PDF, degrees
    garbled_text_layer: bool = False  # a text layer existed but was junk, so the page was OCR'd


def text_layer_score(text: str) -> float:
    tokens = [t.strip("(\"'") for t in text.split()]
    tokens = [t for t in tokens if t]
    if not tokens:
        return 1.0
    return sum(bool(_WORDLIKE.match(t)) for t in tokens) / len(tokens)


def page_count(path: Path) -> int:
    return len(pdfium.PdfDocument(str(path)))


def render(page: pdfium.PdfPage, dpi: int = OCR_DPI) -> Image.Image:
    # pypdfium2 annotates scale as int, but it is a float factor (72 dpi = 1.0).
    return page.render(scale=dpi / 72).to_pil().convert("L")  # pyright: ignore[reportArgumentType]


def ink_fraction(image: Image.Image, threshold: int = 160) -> float:
    gray = image.convert("L")
    hist = gray.histogram()
    dark = sum(hist[:threshold])
    return dark / max(1, gray.width * gray.height)


def text_layer(page: pdfium.PdfPage) -> str:
    textpage = page.get_textpage()
    try:
        return textpage.get_text_range().replace("\r\n", "\n").replace("\r", "\n")
    finally:
        textpage.close()


def extract_pages(path: Path, ocr: OcrEngine | None = None, dpi: int = OCR_DPI) -> Iterator[PageText]:
    """Yield one PageText per page. Without an OCR engine, image-only pages come back with empty text
    and method ``ocr_pending`` so they can be counted and processed later."""
    pdf = pdfium.PdfDocument(str(path))
    try:
        for i in range(len(pdf)):
            page = pdf[i]
            rotation = page.get_rotation()
            text = text_layer(page)
            garbled = len(text.strip()) >= MIN_TEXT_CHARS and text_layer_score(text) < MIN_TEXT_LAYER_SCORE
            if len(text.strip()) >= MIN_TEXT_CHARS and not garbled:
                yield PageText(i + 1, text, "text_layer", rotation=rotation)
                continue
            kept = "" if garbled else text.strip()
            image = render(page, dpi=dpi)
            if ink_fraction(image) < BLANK_INK_FRACTION:
                yield PageText(i + 1, kept, "blank", rotation=rotation, garbled_text_layer=garbled)
            elif ocr is None:
                yield PageText(i + 1, kept, "ocr_pending", rotation=rotation, garbled_text_layer=garbled)
            else:
                result = ocr.ocr(image)
                yield PageText(i + 1, result.text, "ocr", result.engine, result.confidence, rotation, garbled)
    finally:
        pdf.close()
