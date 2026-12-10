"""Migration and SQL tests. Run with PLUMBLINE_TEST_DATABASE_URL set (CI does this)."""

from decimal import Decimal

import psycopg
import pytest
from psycopg.rows import dict_row

from plumbline import jobs
from plumbline.llm.budget import BudgetGuard, BudgetPaused, PostgresBudgetStore

pytestmark = pytest.mark.db


def test_seed_creates_synthetic_demo_project(conn: psycopg.Connection) -> None:
    row = conn.execute("select is_synthetic, is_demo from projects where is_demo").fetchone()
    assert row == {"is_synthetic": True, "is_demo": True}


def test_synthetic_document_requires_generator_version(conn: psycopg.Connection) -> None:
    pid = conn.execute("select id from projects limit 1").fetchone()["id"]  # type: ignore[index]
    with pytest.raises(psycopg.errors.CheckViolation):
        conn.execute(
            "insert into documents (project_id, kind, title, sha256, is_synthetic)"
            " values (%s, 'rfi_log', 'x', 'h', true)",
            (pid,),
        )


def test_rls_enabled_on_every_table(conn: psycopg.Connection) -> None:
    rows = conn.execute(
        "select relname from pg_class"
        " where relkind = 'r' and relnamespace = 'public'::regnamespace and not relrowsecurity"
    ).fetchall()
    assert rows == []


def test_two_workers_never_claim_the_same_job(db_url: str, conn: psycopg.Connection) -> None:
    jobs.enqueue(conn, "ocr", {"doc": 1})
    with (
        psycopg.connect(db_url, row_factory=dict_row) as a,  # type: ignore[arg-type]
        psycopg.connect(db_url, row_factory=dict_row) as b,  # type: ignore[arg-type]
    ):
        first = jobs.claim(a, "worker-a")  # a's transaction stays open, row locked
        second = jobs.claim(b, "worker-b")
        assert first is not None and second is None
        a.commit()


def test_failed_job_retries_then_fails(conn: psycopg.Connection) -> None:
    job_id = jobs.enqueue(conn, "ocr")
    conn.execute("update jobs set max_attempts = 2 where id = %s", (job_id,))
    for expected in ("queued", "failed"):
        assert jobs.claim(conn, "w") is not None
        jobs.finish(conn, job_id, error="boom")
        conn.execute("update jobs set run_after = now() where id = %s", (job_id,))
        status = conn.execute("select status from jobs where id = %s", (job_id,)).fetchone()["status"]  # type: ignore[index]
        assert status == expected


def test_postgres_budget_store_enforces_the_cap(db_url: str, conn: psycopg.Connection) -> None:
    store = PostgresBudgetStore(lambda: psycopg.connect(db_url, row_factory=dict_row))  # type: ignore[arg-type]
    guard = BudgetGuard(store, cap_usd=Decimal("20"))
    r = guard.reserve(model="claude-haiku-5-5", purpose="t", worst_case_usd=Decimal("16"))
    guard.settle(
        r, cost_usd=Decimal("15.5"), usage={"input_tokens": 10, "output_tokens": 5}, request_id="msg_1"
    )
    assert guard.month_to_date() == Decimal("15.5")
    with pytest.raises(BudgetPaused):
        guard.reserve(model="claude-haiku-5-5", purpose="t", worst_case_usd=Decimal("1"))
    spent = conn.execute("select spent_usd from llm_spend_monthly").fetchone()["spent_usd"]  # type: ignore[index]
    assert spent == Decimal("15.5")
