import os
import subprocess
from collections.abc import Iterator
from pathlib import Path

import psycopg
import pytest
from psycopg.conninfo import conninfo_to_dict
from psycopg.rows import dict_row

ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture(scope="session")
def db_url() -> Iterator[str]:
    url = os.environ.get("PLUMBLINE_TEST_DATABASE_URL")
    if not url:
        pytest.skip("PLUMBLINE_TEST_DATABASE_URL not set")
    # These tests drop and recreate the public schema: never run them against a real database.
    dbname = conninfo_to_dict(url).get("dbname", "")
    if "test" not in str(dbname):
        pytest.fail(
            f"refusing to run destructive DB tests against database {dbname!r} (name must contain 'test')"
        )
    with psycopg.connect(url, autocommit=True) as conn:
        conn.execute(
            "drop schema public cascade; drop schema if exists private cascade; create schema public;"
        )
    subprocess.run([str(ROOT / "scripts" / "apply_migrations.sh"), url], check=True, capture_output=True)
    yield url


@pytest.fixture
def conn(db_url: str) -> Iterator[psycopg.Connection]:
    with psycopg.connect(db_url, autocommit=True, row_factory=dict_row) as c:  # type: ignore[arg-type]
        c.execute("truncate jobs, llm_calls restart identity cascade")
        yield c


@pytest.fixture
def db(db_url: str) -> Iterator[psycopg.Connection]:
    with psycopg.connect(db_url, autocommit=True, row_factory=dict_row) as c:  # type: ignore[arg-type]
        c.execute("truncate projects, sources restart identity cascade")
        yield c
