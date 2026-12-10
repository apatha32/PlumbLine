// Build snapshots written by `uv run python -m plumbline.report export` into public/data/.
// Both pages read them at build time, so the published page always matches the committed JSON,
// and the same files stay downloadable at <site>/data/*.json. Never edit them by hand: CI fails
// when they no longer match the repo (ADR-030).
import activityJson from '../../public/data/activity.json'
import dataJson from '../../public/data/data.json'
import evalsJson from '../../public/data/evals.json'
import labelsJson from '../../public/data/labels.json'
import milestonesJson from '../../public/data/milestones.json'
import statusJson from '../../public/data/status.json'

export type Meta = { schema_version: number; generated_at: string; commit: string }
export type MilestoneStatus = 'done' | 'in_progress' | 'planned'
export type Link = { label: string; href: string }

export type Milestone = {
  id: string
  title: string
  summary: string
  exit: string
  status: MilestoneStatus
  evidence: Link[]
  adrs: string[]
}

export type Project = {
  code: string
  name: string
  files: number
  documents: Record<string, number>
  pages: number
  methods: { text_layer: number; ocr: number; blank: number }
  junk_text_layer: number
  ocr_confidence_mean: number | null
  pii_redactions: number
  sections: number
  contents: { has_contents_page: boolean; entries: number; found: number }
  page_counts: { compared: number; agree: number }
  sheets: { pages: number; unresolved: number }
  questions: number
  references: { total: number; resolved: number }
}

export type Issue = { id: number; type: string; project: string; document: string; page: number | string | null; detail: string }

export type SyntheticProject = {
  twin_of: string
  name: string
  rfis: number
  open_at_export: number
  raw_rows: number
  rows_after_cleaning: number
  duplicates_removed: number
  dates_repaired: number
  trades_filled_from_section: number
  opened_exact: number
  closed_exact: number
  trade_exact: number
}

export type DataSnapshot = {
  meta: Meta
  report: { generated: string; href: string }
  source: { publisher: string; listing_url: string }
  real: {
    projects: Project[]
    totals: Record<'files' | 'pages' | 'text_layer' | 'ocr' | 'blank' | 'pii_redactions' | 'sections' | 'questions' | 'references' | 'references_resolved' | 'issues', number>
    redaction_audit: {
      old_pattern_matches: number
      new_pattern_matches: number
      dropped: number
      dropped_by_kind: Record<string, number>
      added: number
      scope: string
      review: string
    }
    duplicates: { page_texts_in_more_than_one_document: number; across_projects: number; only_in_spec_books: number; addendum_and_spec_book: number }
    issues: Issue[]
  }
  synthetic: { generator_version: string | null; seed: number | null; projects: SyntheticProject[] }
}

export type LabelTarget = { id: string; name: string; unit: string; done: number; target: number; milestone: string; note: string }
export type LabelsSnapshot = {
  meta: Meta
  prelabels_sealed: boolean
  targets: LabelTarget[]
  agreement: null | {
    items: number
    division_items: number
    division_kappa: number | null
    division_agreement: number | null
    primary_top1_agreement: number | null
    top5_overlap: number | null
    both_none: number
    unsure_human: number
    disagreements: number
  }
}

export type OcrRow = {
  set: string
  pages: number
  label: string
  engine: 'Tesseract' | 'docTR'
  cer: number
  word_f1: number
  ids_found: number | null
  ids_total: number
  seconds_per_page: number
}
export type Metric = {
  id: string
  name: string
  compare: string
  target: string | null
  milestone: string
  results_href: string | null
  result: null | { kind: 'comparison'; rows: OcrRow[]; chosen: string; adr: string }
}

export type Commit = { sha: string; date: string; subject: string; href: string }
export type ActivityGroup = { milestone: string; commits: Commit[] }

export type Block =
  | { type: 'p'; text: string }
  | { type: 'list'; items: { level: number; text: string }[] }
  | { type: 'table'; header: string[]; rows: string[][] }
export type Adr = {
  number: string
  title: string
  anchor: string
  date: string | null
  status: string
  status_line: string | null
  area: string
  phase_area: string | null
  sections: { heading: string; blocks: Block[] }[]
}

export const status = statusJson as {
  meta: Meta
  current_milestone: string | null
  current_title: string | null
  done: string[]
  headline: { label: string; value: number }[]
}
export const milestones = milestonesJson as { meta: Meta; current: string | null; milestones: Milestone[] }
export const data = dataJson as DataSnapshot
export const labels = labelsJson as LabelsSnapshot
export const evals = evalsJson as { meta: Meta; metrics: Metric[] }
export const activity = activityJson as { meta: Meta; groups: ActivityGroup[] }

/** The ADR explorer is the largest snapshot (~120 KB): load it as its own chunk. */
export const loadAdrs = () =>
  import('../../public/data/adrs.json').then((m) => m.default as { meta: Meta; source_href: string; adrs: Adr[] })

export const REPO_URL = 'https://github.com/apatha32/PlumbLine'
export const commitUrl = (sha: string) => `${REPO_URL}/commit/${sha}`
