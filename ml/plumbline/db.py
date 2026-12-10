"""Postgres connections (Supabase in production, a disposable Postgres in tests)."""

from __future__ import annotations

import psycopg
from psycopg.rows import dict_row

from plumbline.config import get_settings


def connect(database_url: str | None = None) -> psycopg.Connection:
    url = database_url or get_settings().database_url
    if not url:
        raise RuntimeError("DATABASE_URL is not set")
    return psycopg.connect(url, row_factory=dict_row)  # type: ignore[arg-type]
