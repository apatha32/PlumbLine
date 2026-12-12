-- Read helpers for the product app (ADR-034). Every view runs with the reader's rights
-- (security_invoker), so the policies in 20261212000000_app_shell.sql decide what each one returns.

-- Whether the signed-in viewer is a member (sees synthetic data and spend). Safe to expose: it only
-- answers for the caller.
create function viewer_is_member()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.is_member();
$$;
grant execute on function viewer_is_member() to anon, authenticated;

-- Per document: pages by where their text came from, and how many have a published image.
create view document_stats with (security_invoker = true) as
select d.id as document_id,
       d.project_id,
       count(p.id)::int                                            as pages,
       count(p.id) filter (where p.method = 'text_layer')::int     as text_layer,
       count(p.id) filter (where p.method = 'ocr')::int            as ocr,
       count(p.id) filter (where p.method = 'blank')::int          as blank,
       count(p.id) filter (where p.method = 'ocr_pending')::int    as ocr_pending,
       count(p.id) filter (where p.garbled_text_layer)::int        as garbled_text_layer,
       count(p.id) filter (where p.image_path is not null)::int    as images,
       coalesce(sum(p.pii_redactions), 0)::int                     as pii_redactions,
       avg(p.ocr_confidence) filter (where p.method = 'ocr')::real as ocr_confidence
  from documents d
  left join pages p on p.document_id = d.id
 group by d.id, d.project_id;

-- Per project: the overview counts.
create view project_stats with (security_invoker = true) as
select pr.id as project_id,
       (select count(*) from documents d where d.project_id = pr.id)::int                      as documents,
       (select count(*) from pages p join documents d on d.id = p.document_id
         where d.project_id = pr.id)::int                                                       as pages,
       (select count(*) from spec_sections s where s.project_id = pr.id)::int                   as sections,
       (select count(*) from sheets sh where sh.project_id = pr.id)::int                        as sheets,
       (select count(*) from sheets sh where sh.project_id = pr.id and sh.sheet_number is null)::int
                                                                                               as sheets_unresolved,
       (select count(*) from rfis r where r.project_id = pr.id)::int                            as questions,
       (select count(*) from rfis r where r.project_id = pr.id and r.status = 'open')::int      as open_questions,
       (select count(*) from rfi_references rr join rfis r on r.id = rr.rfi_id
         where r.project_id = pr.id)::int                                                       as references_total,
       (select count(*) from rfi_references rr join rfis r on r.id = rr.rfi_id
         where r.project_id = pr.id and rr.resolved)::int                                       as references_resolved
  from projects pr;

grant select on document_stats, project_stats to anon, authenticated;
