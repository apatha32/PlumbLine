"""Plumbline API/inference worker (Railway). Heavy batch work does not run here (ADR-023)."""

from __future__ import annotations

from fastapi import FastAPI

import plumbline
from plumbline.config import get_settings
from plumbline.logging import configure_logging

configure_logging(get_settings().log_level)

app = FastAPI(title="Plumbline worker", version=plumbline.__version__)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "version": plumbline.__version__, "env": get_settings().env}
