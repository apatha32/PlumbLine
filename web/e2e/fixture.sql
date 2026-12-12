-- Test fixture for the Playwright smoke tests in CI. TEST DATA, NOT A REAL PROJECT: CI has no access to
-- the real bid documents (they stay local, DATA_SOURCES.md). It is loaded only into the throwaway local
-- Supabase that CI starts, never into a real database. Names say so, so it can't be mistaken for data.
insert into projects (id, name, owner_org) values
  ('00000000-0000-4000-8000-000000000001', 'TS-C0001 E2E fixture – test data, not a real project', 'Test fixture');
insert into projects (id, name, owner_org, is_synthetic) values
  ('00000000-0000-4000-8000-000000000002', 'SYNTHETIC twin of TS-C0001 E2E fixture', 'synthetic', true);

insert into documents (id, project_id, kind, title, sha256, page_count) values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'spec_book', 'TS-C0001 Fixture Specs', 'fixture-specs', 2),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001', 'addendum', 'TS-C0001 Fixture Addendum 1', 'fixture-add1', 1);

insert into pages (id, document_id, page_no, text, method) values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000101', 1,
   E'FIXTURE CONTENTS\n22 14 26 Facility Storm Drainage', 'text_layer'),
  ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000101', 2,
   E'SECTION 22 14 26 - FACILITY STORM DRAINAGE\nPART 1 GENERAL\nRoof drains shall be cast iron with a flashing clamp.', 'text_layer'),
  ('00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000102', 1,
   E'ADDENDUM 1\nQUESTIONS AND ANSWERS\nQ1. Which roof drain body is required at the canopy? See 22 14 26.\nA. Cast iron, per the section.', 'text_layer');

insert into spec_sections (id, project_id, document_id, csi_number, division, title, page_start, page_end, marked_pages) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101',
   '22 14 26', '22', 'FACILITY STORM DRAINAGE', 2, 2, 1);

insert into rfis (id, project_id, phase, number, question, answer, status, source_document_id, source_page) values
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000001', 'bid', 'A1-Q1',
   'Which roof drain body is required at the canopy? See 22 14 26.', 'Cast iron, per the section.', 'closed',
   '00000000-0000-4000-8000-000000000102', 1);
insert into rfis (project_id, phase, number, question, status, is_synthetic, generator_version) values
  ('00000000-0000-4000-8000-000000000002', 'construction', 'RFI-001', 'Synthetic fixture question about roof drains', 'open', true, 'fixture');

insert into rfi_references (rfi_id, spec_section_id, ref_text) values
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000301', '22 14 26');

insert into page_spans (page_id, kind, ref_id, char_start, char_end) values
  ('00000000-0000-4000-8000-000000000202', 'section_heading', '00000000-0000-4000-8000-000000000301', 0, 42),
  ('00000000-0000-4000-8000-000000000203', 'rfi_question', '00000000-0000-4000-8000-000000000401', 33, 99);
