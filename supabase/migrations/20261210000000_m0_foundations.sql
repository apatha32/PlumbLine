-- M0 foundations: projects, sources, documents, the job queue and LLM cost logging.
-- Later milestones add their own tables in their own migrations (pgvector arrives with chunks in M2).
-- RLS is enabled on every table with no policies yet: anon/authenticated clients see nothing,
-- the service role (workers) bypasses RLS. Per-project policies arrive with auth in M6.

-- Projects --------------------------------------------------------------------------------------
create table projects (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  owner_org     text,
  is_synthetic  boolean not null default false,
  is_demo       boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Sources: mirrors DATA_SOURCES.md ------------------------------------------------------------------
create table sources (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  url            text,
  kind           text not null check (kind in ('public_bid_package', 'records_request', 'synthetic', 'other')),
  terms_summary  text not null,                 -- no source enters the database without its terms
  terms_url      text,
  retrieved_at   timestamptz,
  notes          text,
  created_at     timestamptz not null default now()
);

-- Documents: raw files in Storage ---------------------------------------------------------------------
create table documents (
  id                 uuid primary key default gen_random_uuid(),
  project_id         uuid not null references projects (id) on delete cascade,
  source_id          uuid references sources (id),
  kind               text not null check (kind in ('spec_book', 'drawing_set', 'addendum', 'rfi_log', 'schedule', 'other')),
  title              text not null,
  revision           text,
  storage_path       text,
  sha256             text not null,
  page_count         integer check (page_count >= 0),
  is_synthetic       boolean not null default false,
  generator_version  text,
  created_at         timestamptz not null default now(),
  unique (project_id, sha256),
  -- ADR-020: synthetic rows always say which generator made them
  check (not is_synthetic or generator_version is not null)
);
create index documents_project_idx on documents (project_id);

-- Job queue (ADR-026) -----------------------------------------------------------------------------------
create table jobs (
  id            bigint generated always as identity primary key,
  kind          text not null,
  status        text not null default 'queued'
                check (status in ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  payload       jsonb not null default '{}'::jsonb,
  attempts      integer not null default 0,
  max_attempts  integer not null default 3 check (max_attempts >= 1),
  run_after     timestamptz not null default now(),
  locked_by     text,
  locked_at     timestamptz,
  error         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index jobs_runnable_idx on jobs (run_after, id) where status = 'queued';

-- Claim the oldest runnable job. SKIP LOCKED lets many workers poll without blocking each other.
create function claim_job(p_worker text, p_kinds text[] default null)
returns setof jobs
language sql
as $$
  update jobs j
     set status = 'running', locked_by = p_worker, locked_at = now(),
         attempts = j.attempts + 1, updated_at = now()
   where j.id = (
           select id from jobs
            where status = 'queued' and run_after <= now()
              and (p_kinds is null or kind = any (p_kinds))
            order by run_after, id
            for update skip locked
            limit 1)
  returning j.*;
$$;

-- Finish a job. On error, retry with exponential backoff until max_attempts, then fail.
create function finish_job(p_id bigint, p_error text default null)
returns void
language sql
as $$
  update jobs
     set status = case when p_error is null then 'succeeded'
                       when attempts < max_attempts then 'queued'
                       else 'failed' end,
         run_after = case when p_error is not null and attempts < max_attempts
                          then now() + make_interval(mins => power(2, attempts)::int)
                          else run_after end,
         error = p_error, locked_by = null, locked_at = null, updated_at = now()
   where id = p_id and status = 'running';
$$;

-- LLM cost log and budget guard backing store (ADR-022) ---------------------------------------------
create table llm_calls (
  id                           bigint generated always as identity primary key,
  created_at                   timestamptz not null default now(),
  finished_at                  timestamptz,
  model                        text not null,
  purpose                      text not null,
  status                       text not null check (status in ('reserved', 'completed', 'released', 'unknown')),
  reserved_usd                 numeric(12, 6) not null check (reserved_usd >= 0),
  cost_usd                     numeric(12, 6) check (cost_usd >= 0),
  input_tokens                 integer,
  output_tokens                integer,
  cache_creation_input_tokens  integer,
  cache_read_input_tokens      integer,
  request_id                   text,
  job_id                       bigint references jobs (id) on delete set null,
  error                        text,
  check (status <> 'completed' or cost_usd is not null)
);
create index llm_calls_created_idx on llm_calls (created_at);

-- Monthly spend for the model-health page. Open and unknown reservations count at their worst case.
create view llm_spend_monthly as
select date_trunc('month', created_at at time zone 'utc')::date as month,
       sum(case when status = 'completed' then cost_usd
                when status in ('reserved', 'unknown') then reserved_usd
                else 0 end)                                   as spent_usd,
       count(*) filter (where status = 'completed')            as completed_calls,
       count(*) filter (where status in ('reserved', 'unknown')) as open_or_unknown_calls
  from llm_calls
 group by 1;

alter table projects  enable row level security;
alter table sources   enable row level security;
alter table documents enable row level security;
alter table jobs      enable row level security;
alter table llm_calls enable row level security;
