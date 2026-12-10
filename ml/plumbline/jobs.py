"""Postgres-backed job queue (ADR-026): the web app enqueues, workers claim with SKIP LOCKED."""

from __future__ import annotations

from typing import Any

import psycopg
from psycopg.types.json import Jsonb


def enqueue(conn: psycopg.Connection, kind: str, payload: dict[str, Any] | None = None) -> int:
    row = conn.execute(
        "insert into jobs (kind, payload) values (%s, %s) returning id", (kind, Jsonb(payload or {}))
    ).fetchone()
    assert row is not None
    return int(row["id"])  # type: ignore[index]


def claim(conn: psycopg.Connection, worker: str, kinds: list[str] | None = None) -> dict[str, Any] | None:
    """Claim the oldest runnable job (or None). Safe to call from many workers at once."""
    return conn.execute("select * from claim_job(%s, %s)", (worker, kinds)).fetchone()  # type: ignore[return-value]


def finish(conn: psycopg.Connection, job_id: int, *, error: str | None = None) -> None:
    conn.execute("select finish_job(%s, %s)", (job_id, error))
