"""Row-level security for the product app (ADR-034): what the public demo, a signed-in stranger and a
member can see, and that the app's roles cannot write. Runs against the same policies Supabase uses
(scripts/supabase_shim.sql supplies auth.jwt() and the roles on plain Postgres)."""

import json
from collections.abc import Iterator

import psycopg
import pytest
from psycopg import sql as pgsql

MEMBER = "member@example.org"


@pytest.fixture
def seeded(db: psycopg.Connection) -> Iterator[psycopg.Connection]:
    db.execute("truncate private.members, jobs, llm_calls restart identity cascade")
    real = db.execute("insert into projects (name) values ('Real project') returning id").fetchone()["id"]  # type: ignore[index]
    synth = db.execute(
        "insert into projects (name, is_synthetic) values ('Synthetic twin', true) returning id"
    ).fetchone()["id"]  # type: ignore[index]
    doc = db.execute(
        "insert into documents (project_id, kind, title, sha256)"
        " values (%s, 'spec_book', 'Specs', 'a') returning id",
        (real,),
    ).fetchone()["id"]  # type: ignore[index]
    page = db.execute(
        "insert into pages (document_id, page_no, text, method)"
        " values (%s, 1, 'roof drains', 'text_layer') returning id",
        (doc,),
    ).fetchone()["id"]  # type: ignore[index]
    db.execute(
        "insert into page_spans (page_id, kind, char_start, char_end) values (%s, 'section_heading', 0, 4)",
        (page,),
    )
    db.execute(
        "insert into spec_sections"
        " (project_id, document_id, csi_number, division, title, page_start, page_end, marked_pages)"
        " values (%s, %s, '22 14 26', '22', 'Facility Storm Drainage', 1, 1, 1)",
        (real, doc),
    )
    db.execute(
        "insert into rfis (project_id, phase, number, question, answer, status) "
        "values (%s, 'bid', 'A1-Q1', 'Which roof drain?', 'Type RD-1.', 'closed')",
        (real,),
    )
    db.execute(
        "insert into rfis (project_id, phase, number, question, status, is_synthetic, generator_version) "
        "values (%s, 'construction', 'RFI-001', 'Synthetic question', 'open', true, 'synth-rfi-v1')",
        (synth,),
    )
    db.execute(
        "insert into llm_calls (model, purpose, status, reserved_usd, cost_usd) "
        "values ('claude-haiku-5-5', 'test', 'completed', 0.01, 0.004)"
    )
    db.execute("insert into private.members (email) values (%s)", (MEMBER,))
    yield db


def as_role(db: psycopg.Connection, role: str, email: str | None, sql: str, params: tuple = ()) -> list[dict]:
    """Run one statement the way the Data API does: as a role, with the request's JWT claims."""
    claims = json.dumps({"role": role, **({"email": email} if email else {})})
    with db.transaction():
        db.execute(pgsql.SQL("set local role {}").format(pgsql.Identifier(role)))
        db.execute("select set_config('request.jwt.claims', %s, true)", (claims,))
        rows = db.execute(sql, params).fetchall()  # type: ignore[assignment]
    return rows  # type: ignore[return-value]


def count(db: psycopg.Connection, role: str, email: str | None, table: str) -> int:
    return as_role(db, role, email, f"select count(*) as n from {table}")[0]["n"]


@pytest.mark.parametrize(
    ("role", "email", "projects", "rfis", "spend_rows"),
    [
        ("anon", None, 1, 1, 0),  # the public demo: real data, no spend
        ("authenticated", "stranger@example.org", 1, 1, 0),  # signed in but not a member: same as the demo
        ("authenticated", MEMBER, 2, 2, 1),  # a member: synthetic data and spend too
    ],
)
def test_who_sees_what(
    seeded: psycopg.Connection, role: str, email: str | None, projects: int, rfis: int, spend_rows: int
):
    assert count(seeded, role, email, "projects") == projects
    assert count(seeded, role, email, "rfis") == rfis
    assert count(seeded, role, email, "llm_calls") == spend_rows
    assert count(seeded, role, email, "llm_spend_monthly") == spend_rows
    assert count(seeded, role, email, "jobs") == 0
    # Real documents, pages, sections and spans are public.
    for table in ("documents", "pages", "spec_sections", "page_spans"):
        assert count(seeded, role, email, table) == 1, table


def test_the_demo_never_sees_synthetic_rows_even_when_asked(seeded: psycopg.Connection):
    rows = as_role(seeded, "anon", None, "select number from rfis where is_synthetic")
    assert rows == []


@pytest.mark.parametrize(
    "sql",
    [
        "insert into projects (name) values ('x')",
        "update rfis set answer = 'changed'",
        "delete from pages",
        "truncate rfis cascade",
        "select * from claim_job('web')",
        # The only route to a Claude call is a worker picking up a job; the demo can't queue, finish or
        # record one.
        "insert into jobs (kind) values ('draft_answer')",
        "select finish_job(1, null)",
        "insert into llm_calls (model, purpose, status, cost_usd, reserved_usd)"
        " values ('claude-opus-5-5', 'x', 'completed', 0, 0)",
        "update llm_calls set cost_usd = 0",
    ],
)
@pytest.mark.parametrize(("role", "email"), [("anon", None), ("authenticated", MEMBER)])
def test_the_app_roles_cannot_write(seeded: psycopg.Connection, role: str, email: str | None, sql: str):
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        as_role(seeded, role, email, sql)


def test_search_finds_sections_by_page_text_and_questions(seeded: psycopg.Connection):
    rows = as_role(seeded, "anon", None, "select kind, label, snippet from search_kb('roof drain')")
    kinds = {r["kind"]: r for r in rows}
    assert kinds["section"]["label"] == "22 14 26"
    assert "<<roof>>" in kinds["section"]["snippet"]
    assert kinds["rfi"]["label"] == "A1-Q1"


def test_search_scope_and_rls_together(seeded: psycopg.Connection):
    # The demo asking for synthetic rows gets nothing; a member gets the synthetic RFI.
    assert as_role(seeded, "anon", None, "select * from search_kb('question', null, 'synthetic')") == []
    member = as_role(
        seeded, "authenticated", MEMBER, "select label from search_kb('question', null, 'synthetic')"
    )
    assert [r["label"] for r in member] == ["RFI-001"]
    # Exact section numbers rank first.
    top = as_role(seeded, "anon", None, "select label from search_kb('22 14 26')")
    assert top[0]["label"] == "22 14 26"


# Functions the app's roles may run. Every other function (job queue, budget, anything added later)
# must be closed to them: a new function is executable by PUBLIC by default, so this list fails loudly.
READ_ONLY_FUNCTIONS = {
    "private.can_see(p_is_synthetic boolean)",
    "private.is_member()",
    "public.search_kb(q text, p_project uuid, p_scope text, p_limit integer)",
    "public.viewer_is_member()",
}


@pytest.mark.parametrize("role", ["anon", "authenticated"])
def test_the_app_roles_can_run_only_the_read_only_functions(seeded: psycopg.Connection, role: str):
    rows = seeded.execute(
        "select n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as f"
        " from pg_proc p join pg_namespace n on n.oid = p.pronamespace"
        " where n.nspname in ('public', 'private')"
        " and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')"
        " and has_function_privilege(%s, p.oid, 'execute')",
        (role,),
    ).fetchall()
    assert {r["f"] for r in rows} == READ_ONLY_FUNCTIONS  # type: ignore[index]
