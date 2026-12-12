import 'server-only'
import { cache } from 'react'
import type { Database } from '@/lib/database.types'
import { supabase } from '@/lib/supabase/server'
import { getViewer, type Scope } from '@/lib/viewer'

// The app's data access layer. Every function reads as the visitor through RLS (ADR-034): the public
// demo gets real rows only, whatever it asks for. Functions throw on database errors so the route's
// error boundary shows them; "not found" comes back as null.

type Tables = Database['public']['Tables']
type Views = Database['public']['Views']
export type Project = Tables['projects']['Row']
export type ProjectStats = Views['project_stats']['Row']
export type DocumentRow = Tables['documents']['Row']
export type DocumentStats = Views['document_stats']['Row']
export type PageRow = Omit<Tables['pages']['Row'], 'search'>
export type Span = Tables['page_spans']['Row']
export type Section = Omit<Tables['spec_sections']['Row'], 'search'>
export type Sheet = Tables['sheets']['Row']
export type Rfi = Omit<Tables['rfis']['Row'], 'search'>
export type SearchHit = Database['public']['Functions']['search_kb']['Returns'][number]

type Result = { data: unknown; error: { message: string } | null }

/** A list query's rows. Database errors throw, so the route's error boundary shows them. */
function rows<R extends Result>(result: R): NonNullable<R['data']> {
  if (result.error) throw new Error(result.error.message)
  return (result.data ?? []) as NonNullable<R['data']>
}

/** A single-row query's row, or null when there is none. */
function one<R extends Result>(result: R): NonNullable<R['data']> | null {
  if (result.error) throw new Error(result.error.message)
  return (result.data ?? null) as NonNullable<R['data']> | null
}

/** View columns come back nullable from the type generator; counts are never null in practice. */
const n = (v: number | null | undefined) => v ?? 0

const applyScope = (scope: Scope) => (scope === 'all' ? null : scope === 'synthetic')

/** "EW-C6623" from "EW-C6623 Ginkgo …" or "SYNTHETIC twin of EW-C6623 …". */
export const projectCode = (name: string) => name.match(/\b([A-Z]{2}-C\d+)\b/)?.[1] ?? null
/** The project's name without its code or the synthetic prefix. */
export const projectTitle = (name: string) =>
  name.replace(/^SYNTHETIC twin of /, '').replace(/^[A-Z]{2}-C\d+\s+/, '')

// Projects -------------------------------------------------------------------------------------------
export const listProjects = cache(async () => {
  const { scope } = await getViewer()
  const db = await supabase()
  let q = db.from('projects').select('*').order('is_synthetic').order('name')
  const synthetic = applyScope(scope)
  if (synthetic !== null) q = q.eq('is_synthetic', synthetic)
  const projects = rows(await q)
  const stats = rows(await db.from('project_stats').select('*'))
  const byId = new Map(stats.map((s) => [s.project_id, s]))
  return projects.map((p) => ({ ...p, stats: byId.get(p.id) ?? null }))
})

export const getProject = cache(async (id: string) => {
  if (!isUuid(id)) return null
  const db = await supabase()
  const project = one(await db.from('projects').select('*').eq('id', id).maybeSingle())
  if (!project) return null
  const stats = one(await db.from('project_stats').select('*').eq('project_id', id).maybeSingle())
  return { ...project, stats }
})

// Data-quality issues from the latest real report (plumbline.data.quality) ---------------------------
export type Issue = { id?: number; type: string; project: string; document: string; page: number | string | null; detail: string }

export const latestIssues = cache(async (): Promise<Issue[]> => {
  const db = await supabase()
  const row = one(
    await db
      .from('data_quality_reports')
      .select('report, created_at')
      .eq('data_class', 'real')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  )
  const report = row?.report as { issues?: Issue[] } | undefined
  return report?.issues ?? []
})

// Documents ------------------------------------------------------------------------------------------
export const listDocuments = cache(async (projectId: string) => {
  const db = await supabase()
  const [docs, stats, project, issues] = await Promise.all([
    db.from('documents').select('*').eq('project_id', projectId).order('kind').order('title'),
    db.from('document_stats').select('*').eq('project_id', projectId),
    getProject(projectId),
    latestIssues(),
  ])
  const byId = new Map(
    rows(stats).map((s) => [
      s.document_id,
      {
        pages: n(s.pages),
        text_layer: n(s.text_layer),
        ocr: n(s.ocr),
        blank: n(s.blank),
        ocr_pending: n(s.ocr_pending),
        garbled_text_layer: n(s.garbled_text_layer),
        images: n(s.images),
        pii_redactions: n(s.pii_redactions),
        ocr_confidence: s.ocr_confidence,
      },
    ]),
  )
  const code = project && !project.is_synthetic ? projectCode(project.name) : null
  return rows(docs).map((d) => ({
    ...d,
    stats: byId.get(d.id) ?? null,
    issues: code ? issues.filter((i) => i.project === code && i.document === d.title) : [],
  }))
})

export const getDocument = cache(async (id: string) => {
  if (!isUuid(id)) return null
  const db = await supabase()
  return one(await db.from('documents').select('*').eq('id', id).maybeSingle())
})

// Pages and the viewer -------------------------------------------------------------------------------
const PAGE_COLUMNS =
  'id, document_id, page_no, text, method, ocr_engine, ocr_confidence, garbled_text_layer, pii_redactions, image_path, image_width, image_height, image_redactions, created_at'

export const getPage = cache(async (documentId: string, pageNo: number) => {
  const db = await supabase()
  const page = one(
    await db.from('pages').select(PAGE_COLUMNS).eq('document_id', documentId).eq('page_no', pageNo).maybeSingle(),
  ) as PageRow | null
  if (!page) return null
  const [spans, sections, sheet] = await Promise.all([
    db.from('page_spans').select('*').eq('page_id', page.id).order('char_start'),
    db
      .from('spec_sections')
      .select('id, csi_number, title, page_start, page_end')
      .eq('document_id', documentId)
      .lte('page_start', pageNo)
      .gte('page_end', pageNo)
      .order('page_start'),
    db.from('sheets').select('*').eq('document_id', documentId).eq('page_no', pageNo).maybeSingle(),
  ])
  return { page, spans: rows(spans), sections: rows(sections), sheet: one(sheet) }
})

export const getSpan = cache(async (id: string) => {
  if (!isUuid(id)) return null
  const db = await supabase()
  return one(await db.from('page_spans').select('*').eq('id', id).maybeSingle())
})

export async function pageNoOf(pageId: string) {
  const db = await supabase()
  return one(await db.from('pages').select('page_no').eq('id', pageId).maybeSingle())?.page_no ?? null
}

/** The span that anchors a section, sheet or question, for citation links. */
async function spansFor(refIds: string[]) {
  if (!refIds.length) return new Map<string, string>()
  const db = await supabase()
  const found = rows(await db.from('page_spans').select('id, ref_id').in('ref_id', refIds))
  return new Map(found.filter((r) => r.ref_id).map((r) => [r.ref_id as string, r.id]))
}

export const sectionTree = cache(async (projectId: string) => {
  const db = await supabase()
  const sections = rows(
    await db
      .from('spec_sections')
      .select('id, document_id, csi_number, division, title, page_start, page_end, in_toc')
      .eq('project_id', projectId)
      .order('csi_number'),
  )
  const spans = await spansFor(sections.map((s) => s.id))
  const divisions = new Map<string, (typeof sections[number] & { span: string | null })[]>()
  for (const s of sections) {
    const list = divisions.get(s.division) ?? []
    list.push({ ...s, span: spans.get(s.id) ?? null })
    divisions.set(s.division, list)
  }
  return [...divisions.entries()].map(([division, items]) => ({ division, sections: items }))
})

export const sheetIndex = cache(async (projectId: string) => {
  const db = await supabase()
  const sheets = rows(
    await db.from('sheets').select('*').eq('project_id', projectId).order('document_id').order('page_no'),
  )
  const spans = await spansFor(sheets.map((s) => s.id))
  const groups = new Map<string, (Sheet & { span: string | null })[]>()
  for (const s of sheets) {
    const key = s.discipline ?? (s.sheet_number ? 'other' : 'unresolved')
    const list = groups.get(key) ?? []
    list.push({ ...s, span: spans.get(s.id) ?? null })
    groups.set(key, list)
  }
  return [...groups.entries()].map(([discipline, items]) => ({ discipline, sheets: items }))
})

// RFIs -----------------------------------------------------------------------------------------------
export type InboxQuery = { q?: string; status?: string; sort?: string; dir?: string }
const SORTS = { number: 'number', asked: 'opened_at', answered: 'closed_at', page: 'source_page' } as const

export const listRfis = cache(async (projectId: string, query: InboxQuery) => {
  const db = await supabase()
  const sort = SORTS[(query.sort ?? 'number') as keyof typeof SORTS] ?? 'number'
  let q = db
    .from('rfis')
    .select(
      'id, project_id, phase, number, subject, question, answer, status, opened_at, closed_at, trade, csi_division, is_synthetic, source_document_id, source_page, rfi_references(count)',
    )
    .eq('project_id', projectId)
    .order(sort, { ascending: query.dir !== 'desc', nullsFirst: false })
  if (query.status === 'open' || query.status === 'closed') q = q.eq('status', query.status)
  if (query.q?.trim()) q = q.textSearch('search', query.q.trim(), { type: 'websearch', config: 'english' })
  const list = rows(await q)
  // Question numbers sort naturally: A1-Q2 before A1-Q10.
  if (sort === 'number') {
    const collator = new Intl.Collator('en', { numeric: true })
    list.sort((a, b) => collator.compare(a.number, b.number) * (query.dir === 'desc' ? -1 : 1))
  }
  const docIds = [...new Set(list.map((r) => r.source_document_id).filter(Boolean))] as string[]
  const docs = docIds.length ? rows(await db.from('documents').select('id, title, addendum_no').in('id', docIds)) : []
  const docById = new Map(docs.map((d) => [d.id, d]))
  return list.map(({ rfi_references, ...r }) => ({
    ...r,
    references: (rfi_references as unknown as { count: number }[])[0]?.count ?? 0,
    source: r.source_document_id ? (docById.get(r.source_document_id) ?? null) : null,
  }))
})

export const getRfi = cache(async (id: string) => {
  if (!isUuid(id)) return null
  const db = await supabase()
  const rfi = one(
    await db
      .from('rfis')
      .select(
        'id, project_id, phase, number, subject, question, answer, status, opened_at, closed_at, submitted_by, responsible_party, csi_division, trade, is_synthetic, generator_version, source_document_id, source_page, attributes',
      )
      .eq('id', id)
      .maybeSingle(),
  )
  if (!rfi) return null
  const refs = rows(
    await db.from('rfi_references').select('id, ref_text, resolved, spec_section_id, sheet_id').eq('rfi_id', id),
  )
  const sectionIds = refs.map((r) => r.spec_section_id).filter(Boolean) as string[]
  const sheetIds = refs.map((r) => r.sheet_id).filter(Boolean) as string[]
  const [sections, sheets, source, spans] = await Promise.all([
    sectionIds.length
      ? db.from('spec_sections').select('id, document_id, csi_number, title, page_start').in('id', sectionIds)
      : Promise.resolve({ data: [], error: null }),
    sheetIds.length
      ? db.from('sheets').select('id, document_id, sheet_number, discipline, page_no').in('id', sheetIds)
      : Promise.resolve({ data: [], error: null }),
    rfi.source_document_id ? getDocument(rfi.source_document_id) : Promise.resolve(null),
    spansFor([id, ...sectionIds, ...sheetIds]),
  ])
  const sectionById = new Map(rows(sections).map((s) => [s.id, s]))
  const sheetById = new Map(rows(sheets).map((s) => [s.id, s]))
  return {
    rfi,
    source,
    questionSpan: spans.get(id) ?? null,
    references: refs.map((r) => ({
      ...r,
      section: r.spec_section_id ? (sectionById.get(r.spec_section_id) ?? null) : null,
      sheet: r.sheet_id ? (sheetById.get(r.sheet_id) ?? null) : null,
      span: spans.get(r.spec_section_id ?? r.sheet_id ?? '') ?? null,
    })),
  }
})

// Search ---------------------------------------------------------------------------------------------
/**
 * Cmd+K. Full-text search today; at M2 hybrid retrieval replaces the ranking inside search_kb and this
 * signature stays the same.
 */
export async function search(q: string, projectId: string | null): Promise<SearchHit[]> {
  if (!q.trim()) return []
  const { scope } = await getViewer()
  const db = await supabase()
  return rows(
    await db.rpc('search_kb', { q, p_project: projectId ?? undefined, p_scope: scope, p_limit: 20 }),
  ) as SearchHit[]
}

// Model health ---------------------------------------------------------------------------------------
/** Monthly LLM spend. RLS returns rows only to members; everyone else gets an empty list. */
export async function spendByMonth() {
  const db = await supabase()
  return rows(await db.from('llm_spend_monthly').select('*').order('month', { ascending: false }).limit(6))
}

// Helpers --------------------------------------------------------------------------------------------
export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)

/** Where a citation opens: the viewer at the page, with the span highlighted. */
export function citationHref(projectId: string, documentId: string, pageNo: number, span?: string | null, q?: string) {
  const params = new URLSearchParams()
  if (span) params.set('span', span)
  if (q) params.set('q', q)
  const qs = params.toString()
  return `/p/${projectId}/viewer/${documentId}/${pageNo}${qs ? `?${qs}` : ''}`
}
