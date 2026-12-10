-- M1 data foundation: page text, spec sections, drawing sheets, RFIs (bid-phase questions now,
-- construction-phase logs when they exist), their references, and data-quality reports.
-- Every table keeps RLS on with no policies (see the M0 migration); workers use the service role.

-- Documents: bid results are their own kind; addenda carry their number ----------------------------
alter table documents drop constraint documents_kind_check;
alter table documents add constraint documents_kind_check
  check (kind in ('spec_book', 'drawing_set', 'addendum', 'bid_result', 'rfi_log', 'schedule', 'other'));
alter table documents add column addendum_no integer check (addendum_no >= 1);
alter table documents add column source_url text;

-- Pages: one row per PDF page, with where its text came from -------------------------------------------
create table pages (
  id                  uuid primary key default gen_random_uuid(),
  document_id         uuid not null references documents (id) on delete cascade,
  page_no             integer not null check (page_no >= 1),
  text                text not null default '',
  method              text not null check (method in ('text_layer', 'ocr', 'blank', 'ocr_pending')),
  ocr_engine          text,
  ocr_confidence      real check (ocr_confidence between 0 and 1),
  garbled_text_layer  boolean not null default false,
  pii_redactions      integer not null default 0 check (pii_redactions >= 0),
  created_at          timestamptz not null default now(),
  unique (document_id, page_no),
  check ((method = 'ocr') = (ocr_engine is not null))
);

-- Spec sections: output of segmentation -----------------------------------------------------------------
create table spec_sections (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references projects (id) on delete cascade,
  document_id   uuid not null references documents (id) on delete cascade,
  csi_number    text not null check (csi_number ~ '^\d{2} \d{2} \d{2}(\.\d{2})?$'),
  division      text not null check (division ~ '^\d{2}$'),
  title         text,                                  -- as printed in the document, never from MasterFormat
  page_start    integer not null check (page_start >= 1),
  page_end      integer not null,
  marked_pages  integer not null check (marked_pages >= 0),
  in_toc        boolean,                               -- null when the book has no contents page
  toc_pages     integer,                               -- page count the contents page promised
  issues        jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now(),
  check (page_end >= page_start),
  check (division = left(csi_number, 2)),
  unique (document_id, csi_number, page_start)
);
create index spec_sections_project_idx on spec_sections (project_id, csi_number);

-- Drawing sheets: output of sheet identification --------------------------------------------------------
create table sheets (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references projects (id) on delete cascade,
  document_id   uuid not null references documents (id) on delete cascade,
  page_no       integer not null check (page_no >= 1),
  sheet_number  text,                                  -- null when unresolved
  discipline    text,
  method        text not null check (method in ('index', 'prefix', 'sheet_label', 'unresolved')),
  created_at    timestamptz not null default now(),
  unique (document_id, page_no),
  check ((method = 'unresolved') = (sheet_number is null))
);
create index sheets_project_idx on sheets (project_id, sheet_number);

-- RFIs. Bid-phase rows are bidder questions answered in addenda; construction-phase rows are RFI logs.
-- closed_at is null while an RFI is open (right-censored for the survival models).
create table rfis (
  id                  uuid primary key default gen_random_uuid(),
  project_id          uuid not null references projects (id) on delete cascade,
  phase               text not null check (phase in ('bid', 'construction')),
  number              text not null,                   -- "A2-Q10" for addendum 2, question 10
  subject             text,
  question            text not null,
  answer              text,
  opened_at           timestamptz,
  closed_at           timestamptz,
  status              text not null check (status in ('open', 'closed', 'unknown')),
  submitted_by        text,
  responsible_party   text,
  csi_division        text check (csi_division ~ '^\d{2}$'),
  trade               text,
  is_synthetic        boolean not null default false,
  generator_version   text,
  source_document_id  uuid references documents (id) on delete cascade,  -- parsed rows go with their document
  source_page         integer,
  duplicate_of        uuid references rfis (id) on delete set null,
  attributes          jsonb not null default '{}'::jsonb,  -- log fields with no column yet: cost/schedule impact, ...
  created_at          timestamptz not null default now(),
  unique (project_id, phase, number),
  check (not is_synthetic or generator_version is not null),          -- ADR-020
  check (closed_at is null or opened_at is null or closed_at >= opened_at),
  check (status <> 'closed' or answer is not null or closed_at is not null)
);
create index rfis_project_idx on rfis (project_id, phase);

create table rfi_references (
  id               uuid primary key default gen_random_uuid(),
  rfi_id           uuid not null references rfis (id) on delete cascade,
  spec_section_id  uuid references spec_sections (id) on delete cascade,
  sheet_id         uuid references sheets (id) on delete cascade,
  ref_text         text not null,                      -- the reference as written: "31 62 16", "C6.1", "Sheet 51"
  resolved         boolean generated always as (spec_section_id is not null or sheet_id is not null) stored,
  created_at       timestamptz not null default now(),
  check (spec_section_id is null or sheet_id is null)
);
create index rfi_references_rfi_idx on rfi_references (rfi_id);

-- Data-quality reports: the M1 exit artifact, one row per run ---------------------------------------
create table data_quality_reports (
  id           uuid primary key default gen_random_uuid(),
  scope        text not null,                          -- "wa-state-parks" or a project code
  data_class   text not null check (data_class in ('real', 'synthetic')),
  report       jsonb not null,
  markdown     text not null,
  created_at   timestamptz not null default now()
);

alter table pages                enable row level security;
alter table spec_sections        enable row level security;
alter table sheets               enable row level security;
alter table rfis                 enable row level security;
alter table rfi_references       enable row level security;
alter table data_quality_reports enable row level security;
