// What the app can do today, and what arrives with which milestone. Status comes from
// docs/milestones.json (the same file the Build Dashboard reads), so a feature turns live in the app in
// the same commit its milestone is marked done. Nothing here is ever a prediction or a number.
import milestones from '../../docs/milestones.json'

export type Feature = { id: string; name: string; milestone: string; note: string }

export const FEATURES: Feature[] = [
  { id: 'library', name: 'Document library', milestone: 'M1', note: 'Spec books, drawing sets and addenda, page by page' },
  { id: 'viewer', name: 'Spec & drawing viewer', milestone: 'M1', note: 'Page images next to extracted text, with citations' },
  { id: 'bid-qa', name: 'Bid questions & answers', milestone: 'M1', note: 'Real bidder questions answered in addenda' },
  { id: 'search', name: 'Full-text search', milestone: 'M1', note: 'Sections, sheets and questions' },
  { id: 'retrieval', name: 'Hybrid retrieval', milestone: 'M2', note: 'Embeddings + BM25 behind the same search box' },
  { id: 'routing', name: 'Trade routing', milestone: 'M3', note: 'Auto-routes only when confident, else a shortlist' },
  { id: 'close-time', name: 'Close-time prediction', milestone: 'M3', note: 'P50/P80 days to answer, from survival models' },
  { id: 'schedule', name: 'Schedule & risk', milestone: 'M4', note: 'RFI→activity links and Monte Carlo slip risk' },
  { id: 'draft', name: 'Draft answers', milestone: 'M5', note: 'Cited drafts; a human approves before sending' },
  { id: 'monitoring', name: 'Model monitoring', milestone: 'M7', note: 'Drift, coverage and retrain gates' },
]

const status = new Map(milestones.milestones.map((m) => [m.id, m.status]))
export const isLive = (milestone: string) => status.get(milestone) === 'done'
export const feature = (id: string) => FEATURES.find((f) => f.id === id)!
