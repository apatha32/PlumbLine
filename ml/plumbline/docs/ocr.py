"""OCR engines behind one small interface, so the engine is a measured choice (ADR-015), not a hard-wire.

Tesseract runs as a subprocess (no Python binding needed). docTR is optional: it needs the ``ocr`` extra
(PyTorch), which CI does not install.
"""

from __future__ import annotations

import csv
import io
import shutil
import subprocess
from dataclasses import dataclass
from typing import Protocol

from PIL import Image


@dataclass(frozen=True)
class OcrResult:
    text: str
    confidence: float | None  # mean word confidence in [0, 1], when the engine reports one
    engine: str


class OcrEngine(Protocol):
    name: str

    def ocr(self, image: Image.Image) -> OcrResult: ...


class TesseractEngine:
    """Tesseract 5 with automatic page segmentation and orientation detection (``--psm 1``)."""

    def __init__(self, binary: str = "tesseract", psm: int = 1, lang: str = "eng") -> None:
        found = shutil.which(binary)
        if not found:
            raise RuntimeError(
                "tesseract is not installed (brew install tesseract, apt install tesseract-ocr)"
            )
        self.binary = found
        self.psm = psm
        self.lang = lang
        self.name = f"tesseract-psm{psm}"

    def ocr(self, image: Image.Image) -> OcrResult:
        buf = io.BytesIO()
        image.save(buf, format="PNG")
        proc = subprocess.run(
            [self.binary, "stdin", "stdout", "--psm", str(self.psm), "-l", self.lang, "tsv"],
            input=buf.getvalue(),
            capture_output=True,
            check=True,
        )
        return _parse_tsv(proc.stdout.decode("utf-8", "replace"), self.name)


def _parse_tsv(tsv: str, engine: str) -> OcrResult:
    """Rebuild text line by line from Tesseract's TSV, and average the word confidences."""
    lines: dict[tuple[int, int, int, int], list[str]] = {}
    confs: list[float] = []
    for row in csv.DictReader(io.StringIO(tsv), delimiter="\t", quoting=csv.QUOTE_NONE):
        word = (row.get("text") or "").strip()
        if row.get("level") != "5" or not word:
            continue
        key = (int(row["page_num"]), int(row["block_num"]), int(row["par_num"]), int(row["line_num"]))
        lines.setdefault(key, []).append(word)
        conf = float(row["conf"])
        if conf >= 0:
            confs.append(conf / 100)
    text = "\n".join(" ".join(words) for _, words in sorted(lines.items()))
    return OcrResult(text, sum(confs) / len(confs) if confs else None, engine)


class DoctrEngine:
    """docTR text detection + recognition, with page orientation correction."""

    def __init__(self, det_arch: str = "fast_base", reco_arch: str = "crnn_vgg16_bn") -> None:
        try:
            from doctr.models import ocr_predictor  # type: ignore[import-not-found]
        except ImportError as exc:  # pragma: no cover - depends on the optional extra
            raise RuntimeError("docTR needs the ocr extra: uv sync --extra ocr") from exc
        self._model = ocr_predictor(
            det_arch=det_arch,
            reco_arch=reco_arch,
            pretrained=True,
            assume_straight_pages=False,
            detect_orientation=True,
        )
        self.name = f"doctr-{det_arch}-{reco_arch}"

    def ocr(self, image: Image.Image) -> OcrResult:  # pragma: no cover - exercised by the local OCR eval
        import numpy as np  # type: ignore[import-not-found]  # comes with the optional doctr extra

        page = np.asarray(image.convert("RGB"))
        result = self._model([page])
        lines: list[str] = []
        confs: list[float] = []
        for block in result.pages[0].blocks:
            for line in block.lines:
                lines.append(" ".join(w.value for w in line.words))
                confs.extend(float(w.confidence) for w in line.words)
        return OcrResult("\n".join(lines), sum(confs) / len(confs) if confs else None, self.name)
