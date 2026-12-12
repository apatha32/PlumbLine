-- App shell (ADR-033, ADR-034): read access for the product app, full-text search, citation spans and
-- page images. Until now RLS was on with no policies, so only the service role (workers) saw anything.
--
-- Who sees what:
--   anon (the public demo) and any signed-in non-member: real data only.
--   members (emails in private.members, added by hand): everything, including synthetic data and spend.
-- Sign-ups are off (supabase/config.toml and the hosted project's Auth settings), so a magic link never
-- creates an account; membership is still checked here in case sign-ups are ever switched on by mistake.
-- The app only reads. Writes keep going through the workers' service role.

-- Members ----------------------------------------------------------------------------------------
create schema if not exists private;  -- not exposed through the Data API
create table private.members (
  email     text primary key check (email = lower(email)),
  added_at  timestamptz not null default now()
);

create function private.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.members m
     where m.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- A row is visible to everyone if it is real, and to members if it is synthetic.
create function private.can_see(p_is_synthetic boolean)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not p_is_synthetic or private.is_member();
$$;

grant usage on schema private to anon, authenticated;
grant execute on function private.is_member(), private.can_see(boolean) to anon, authenticated;

-- Page images and citation spans ---------------------------------------------------------------------
-- Pages are rendered to images with personal data boxed out (plumbline.data.page_images).
alter table pages add column image_path text;            -- object key in the page-images bucket
alter table pages add column image_width integer check (image_width > 0);
alter table pages add column image_height integer check (image_height > 0);
alter table pages add column image_redactions integer check (image_redactions >= 0);

-- A span of a page's text that a citation can point at, with where it sits on the page image.
-- M1 anchors section headings, sheet numbers and bidder questions; M2 adds retrieval chunks.
create table page_spans (
  id          uuid primary key default gen_random_uuid(),
  page_id     uuid not null references pages (id) on delete cascade,
  kind        text not null check (kind in ('section_heading', 'sheet_number', 'rfi_question', 'chunk')),
  ref_id      uuid,                                   -- the section, sheet or RFI the span belongs to
  char_start  integer not null check (char_start >= 0),
  char_end    integer not null,
  boxes       jsonb not null default '[]'::jsonb,     -- [[x0, y0, x1, y1], ...] as fractions, origin top-left
  created_at  timestamptz not null default now(),
  check (char_end > char_start),
  unique (page_id, kind, char_start, char_end)
);
create index page_spans_ref_idx on page_spans (ref_id);
create index page_spans_page_idx on page_spans (page_id);
alter table page_spans enable row level security;

-- Full-text search (hybrid retrieval replaces the ranking in M2, behind the same function) --------------
alter table pages add column search tsvector generated always as (to_tsvector('english', text)) stored;
create index pages_search_idx on pages using gin (search);

alter table spec_sections add column search tsvector
  generated always as (to_tsvector('english', csi_number || ' ' || coalesce(title, ''))) stored;
create index spec_sections_search_idx on spec_sections using gin (search);

alter table rfis add column search tsvector generated always as (
  to_tsvector('english', number || ' ' || coalesce(subject, '') || ' ' || question || ' ' || coalesce(answer, ''))
) stored;
create index rfis_search_idx on rfis using gin (search);

create index pages_document_idx on pages (document_id, page_no);
create index sheets_document_idx on sheets (document_id, page_no);
create index rfi_references_section_idx on rfi_references (spec_section_id);
create index rfi_references_sheet_idx on rfi_references (sheet_id);

-- Read policies -------------------------------------------------------------------------------------
create policy "projects: real for all, synthetic for members" on projects
  for select to anon, authenticated using (private.can_see(is_synthetic));

create policy "sources: readable" on sources
  for select to anon, authenticated using (true);

create policy "documents: visible project, real unless member" on documents
  for select to anon, authenticated
  using (private.can_see(is_synthetic) and exists (select 1 from projects p where p.id = project_id));

create policy "pages: visible document" on pages
  for select to anon, authenticated
  using (exists (select 1 from documents d where d.id = document_id));

create policy "spec_sections: visible document" on spec_sections
  for select to anon, authenticated
  using (exists (select 1 from documents d where d.id = document_id));

create policy "sheets: visible document" on sheets
  for select to anon, authenticated
  using (exists (select 1 from documents d where d.id = document_id));

create policy "page_spans: visible page" on page_spans
  for select to anon, authenticated
  using (exists (select 1 from pages p where p.id = page_id));

create policy "rfis: visible project, real unless member" on rfis
  for select to anon, authenticated
  using (private.can_see(is_synthetic) and exists (select 1 from projects p where p.id = project_id));

create policy "rfi_references: visible rfi" on rfi_references
  for select to anon, authenticated
  using (exists (select 1 from rfis r where r.id = rfi_id));

create policy "data_quality_reports: real for all, synthetic for members" on data_quality_reports
  for select to anon, authenticated using (private.can_see(data_class = 'synthetic'));

-- Spend and the job queue are private: members only, never the demo.
create policy "llm_calls: members" on llm_calls
  for select to authenticated using (private.is_member());
create policy "jobs: members" on jobs
  for select to authenticated using (private.is_member());

-- The spend view runs with the reader's rights, so llm_calls' policy applies to it.
alter view llm_spend_monthly set (security_invoker = true);

-- The app only reads: take away every write privilege the platform grants by default.
-- (TRUNCATE in particular is not covered by RLS.)
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon, authenticated;
alter default privileges in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon, authenticated;
revoke execute on function claim_job(text, text[]), finish_job(bigint, text) from public, anon, authenticated;

-- Search -------------------------------------------------------------------------------------------
-- One entry point for Cmd+K. p_scope is 'real', 'synthetic' or 'all'; RLS still decides what is visible.
-- Returns spec sections (by title, or by a page inside the section), drawing sheets and RFIs.
create or replace function search_kb(q text, p_project uuid default null, p_scope text default 'real', p_limit integer default 20)
returns table (
  kind          text,
  id            uuid,
  project_id    uuid,
  label         text,
  title         text,
  snippet       text,
  document_id   uuid,
  page_no       integer,
  is_synthetic  boolean,
  rank          real
)
language sql
stable
security invoker
set search_path = public
as $$
  with query as (
    -- Number-shaped queries ("31 23 00", "05 73 16") match as a phrase, so word order counts.
    select case when trim(q) ~ '^[0-9 .]+$' then phraseto_tsquery('english', q)
                else websearch_to_tsquery('english', q) end as tsq,
           trim(q) as raw
  ),
  scoped_projects as (
    select p.id, p.is_synthetic from projects p
     where (p_project is null or p.id = p_project)
       and (p_scope = 'all' or (p_scope = 'synthetic') = p.is_synthetic)
  ),
  section_by_title as (
    select s.id, s.project_id, s.document_id, s.page_start as page_no,
           ts_rank(s.search, query.tsq) * 2 + case when s.csi_number = query.raw then 10 else 0 end as rank
      from spec_sections s, query
     where s.project_id in (select id from scoped_projects)
       and (s.search @@ query.tsq or s.csi_number = query.raw)
  ),
  section_by_page as (
    select distinct on (s.id) s.id, s.project_id, s.document_id, pg.page_no, ts_rank(pg.search, query.tsq) as rank
      from pages pg
      join spec_sections s on s.document_id = pg.document_id and pg.page_no between s.page_start and s.page_end
      cross join query
     where s.project_id in (select id from scoped_projects) and pg.search @@ query.tsq
     order by s.id, ts_rank(pg.search, query.tsq) desc
  ),
  sections as (
    select distinct on (id) * from (
      select * from section_by_title union all select * from section_by_page
    ) x order by id, rank desc
  ),
  hits as (
    select 'section'::text as kind, s.id, s.project_id, s.csi_number as label, s.title,
           s.document_id, h.page_no, sp.is_synthetic, h.rank::real as rank
      from sections h join spec_sections s on s.id = h.id join scoped_projects sp on sp.id = s.project_id
    union all
    select 'rfi', r.id, r.project_id, r.number, coalesce(r.subject, left(r.question, 120)),
           r.source_document_id, r.source_page, r.is_synthetic, ts_rank(r.search, query.tsq)::real
      from rfis r, query
     where r.project_id in (select id from scoped_projects) and r.search @@ query.tsq
    union all
    select 'sheet', sh.id, sh.project_id, sh.sheet_number, d.title, sh.document_id, sh.page_no,
           d.is_synthetic, 5::real
      from sheets sh join documents d on d.id = sh.document_id, query
     where sh.project_id in (select id from scoped_projects)
       and upper(sh.sheet_number) = upper(query.raw)
  ),
  top as (
    select * from hits order by rank desc, label limit least(greatest(p_limit, 1), 50)
  )
  select t.kind, t.id, t.project_id, t.label, t.title,
         case t.kind
           when 'rfi' then ts_headline('english', r.question, query.tsq,
                                       'MaxWords=24, MinWords=10, StartSel=<<, StopSel=>>')
           when 'section' then ts_headline('english', pg.text, query.tsq,
                                           'MaxWords=24, MinWords=10, StartSel=<<, StopSel=>>')
           else null
         end as snippet,
         t.document_id, t.page_no, t.is_synthetic, t.rank
    from top t
    cross join query
    left join rfis r on t.kind = 'rfi' and r.id = t.id
    left join pages pg on t.kind = 'section' and pg.document_id = t.document_id and pg.page_no = t.page_no
   order by t.rank desc, t.label;
$$;
grant execute on function search_kb(text, uuid, text, integer) to anon, authenticated;

-- Page images bucket: public reads (real documents only are uploaded; images are redacted first).
insert into storage.buckets (id, name, public)
values ('page-images', 'page-images', true)
on conflict (id) do nothing;
