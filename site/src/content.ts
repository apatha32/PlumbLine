// All copy for the launch page lives here. Edit freely: components only render it.
//
// Rules for this file:
// - No invented statistics, customers or results. If you add a number, add a real
//   source to `footnotes` and reference it from the copy.
// - Anything marked PLACEHOLDER must be filled in before posting.

export type Status = 'Planned' | 'In progress' | 'Shipped'

export const site = {
  name: 'Plumbline',
  tagline: 'Construction RFI copilot',
  repoUrl: 'https://github.com/apatha32/PlumbLine',
  pagesUrl: 'https://apatha32.github.io/PlumbLine/',
  /** Set to the Vercel URL when the app ships; the Live Demo button turns on automatically. */
  demoUrl: null as string | null,
}

export const nav = {
  links: [
    { label: 'Problem', href: '#problem' },
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Inside', href: '#inside' },
    { label: 'Architecture', href: '#architecture' },
    { label: 'Evaluation', href: '#evaluation' },
    { label: 'Build log', href: '#build-log' },
    { label: 'Build Dashboard', href: `${import.meta.env.BASE_URL}dashboard/` },
  ],
  githubLabel: 'GitHub',
}

export const hero = {
  eyebrow: 'In development · Construction intelligence',
  headlineLines: ['Every RFI answered.', 'Every delay seen coming.'],
  subhead:
    'Plumbline turns messy spec books, drawing sets, RFI logs and schedules into cited answers, trade-routing predictions and critical-path risk alerts for the people running the job.',
  ctas: {
    github: 'View on GitHub',
    demo: 'Live Demo',
    demoPill: 'In development',
    demoTooltip: 'The app is being built in the open. The demo goes live when it can show real, evaluated results.',
    follow: 'Follow the build',
  },
  preview: {
    label: 'Illustrative preview · not real project data',
    spec: {
      sheet: 'SPEC',
      title: 'Section 05 12 00',
      subtitle: 'Structural Steel Framing',
      lines: ['2.1 Materials', '2.3 Fabrication', '3.4 Field Quality Control'],
    },
    rfi: {
      sheet: 'RFI',
      id: 'RFI-042',
      title: 'Embed plate conflict at grid C/4',
      routed: 'Routed → Div 05 · Structural engineer',
      cites: 'Cites: 05 12 00 §2.3 · S-201',
    },
    schedule: {
      sheet: 'P6',
      title: 'Level 3 deck pour',
      note: 'Blocked by open RFI · on critical path',
    },
  },
}

export const problem = {
  label: 'The problem',
  sheet: 'A-101',
  headlineLines: ['The answer exists.', 'It is just buried.'],
  photoCaption: 'Plan sheet · Drafting table',
  intro:
    'On a busy project, the information needed to close an RFI is usually already somewhere in the documents. Finding it, routing the question and seeing what it blocks is the slow part.',
  cards: [
    {
      tag: '01',
      title: 'Scattered across inboxes',
      body: 'RFIs live in email threads, PDF markups and spreadsheet logs. Context gets lost between the field, the GC and the design team.',
    },
    {
      tag: '02',
      title: 'Buried in the spec book',
      body: 'The governing clause is often a single paragraph inside a spec book that runs to hundreds or thousands of pages, cross-referenced to drawings by hand.',
    },
    {
      tag: '03',
      title: 'Silent schedule drag',
      body: 'An open RFI rarely announces which activity it is blocking. By the time it shows up on the critical path, the float is already gone.',
    },
  ],
}

export const pipeline = {
  label: 'How it works',
  sheet: 'M-201',
  headlineLines: ['From a pile of PDFs', 'to a decision on Monday.'],
  intro: 'Scroll to watch documents move through the pipeline.',
  steps: [
    { id: 'docs', code: 'IN', title: 'Messy docs', detail: 'Scanned spec books, drawing sets, RFI and submittal logs, P6 / MS Project schedules.' },
    { id: 'clean', code: 'CL', title: 'Clean & structure', detail: 'OCR, CSI MasterFormat segmentation, sheet-index parsing, de-duplication, date repair.' },
    { id: 'models', code: 'ML', title: 'ML models', detail: 'Confidence-aware trade routing, time-to-close curves and change-order risk, trained on time-split data.' },
    { id: 'agent', code: 'AG', title: 'Agent', detail: 'Drafts responses where every claim cites a spec section or drawing sheet.' },
    { id: 'brief', code: 'PM', title: 'PM brief', detail: 'A weekly list of open RFIs at risk, with the odds each one delays the schedule.' },
  ],
}

export const features = {
  label: "What's inside",
  sheet: 'S-201',
  headlineLines: ['Five layers,', 'one source of truth.'],
  photoCaption: 'Div 03 · Cast-in-place concrete',
  items: [
    {
      code: '01',
      title: 'Document ingestion & cleaning',
      body: 'OCR for scanned pages, PDF parsing, spec segmentation by MasterFormat number, drawing index parsing by discipline prefix, and a data-quality report for every load.',
      highlights: [],
      tags: ['docTR / Tesseract', 'PyMuPDF', 'CSI MasterFormat'],
    },
    {
      code: '02',
      title: 'ML models',
      body: 'Routing by CSI division and responsible party, time-to-close prediction, and a change-order risk flag, each with a model card and a baseline.',
      highlights: [
        { label: 'Conformal routing', text: 'Auto-routes only when confident. Unsure RFIs get a shortlist for a human.' },
        { label: 'Survival modeling', text: 'Predicts a close-date curve, so still-open RFIs count instead of being dropped.' },
      ],
      tags: ['LightGBM', 'XGBoost AFT', 'lifelines'],
    },
    {
      code: '03',
      title: 'Schedule-impact layer',
      body: 'Links open RFIs to activities in Primavera P6 XER and MS Project XML files with a learned matcher, then flags the critical-path work they block.',
      highlights: [
        { label: 'Monte Carlo risk', text: 'Thousands of simulated outcomes give the odds an activity slips, and which RFIs drive it.' },
      ],
      tags: ['P6 XER', 'MS Project XML', 'CPM'],
    },
    {
      code: '04',
      title: 'Cited AI agent',
      body: 'Drafts RFI responses and explains its routing. Claims without a supporting chunk are rejected, and a human approves anything before it is sent.',
      highlights: [],
      tags: ['LangGraph', 'pgvector retrieval', 'Human in the loop'],
    },
    {
      code: '05',
      title: 'Production ML loop',
      body: 'Models improve from the way PMs actually use them, and only ship when they measurably beat the current version.',
      highlights: [
        { label: 'Feedback & retraining', text: 'Every accepted route, edited draft and confirmed link becomes a label for the weekly retrain.' },
      ],
      tags: ['Model registry', 'Drift monitoring', 'Evals in CI'],
    },
  ],
}

export const architecture = {
  label: 'Architecture',
  sheet: 'E-301',
  headlineLines: ['Three services.', 'Clear boundaries.'],
  intro: 'The web app never runs heavy work itself. Workers on Railway do the OCR, training and agent runs, and everything meets in Supabase.',
  caption:
    'Architecture: the Vercel Next.js app talks to Supabase (Postgres, pgvector, Storage, Auth), which the Railway Python workers (ingest and OCR, ML training and inference, agent) read from and write to.',
  nodes: [
    {
      id: 'vercel',
      name: 'Vercel',
      role: 'Next.js app',
      items: ['RFI inbox & review', 'Schedule-risk view', 'Weekly PM brief'],
    },
    {
      id: 'supabase',
      name: 'Supabase',
      role: 'Data & auth',
      items: ['Postgres', 'pgvector', 'Storage', 'Auth', 'Model registry'],
    },
    {
      id: 'railway',
      name: 'Railway',
      role: 'Python workers (FastAPI)',
      items: ['Ingest & OCR', 'ML training & inference', 'Monte Carlo risk engine', 'Agent'],
    },
  ],
  links: [
    { from: 'vercel', to: 'supabase', label: 'queries · auth · files' },
    { from: 'supabase', to: 'railway', label: 'chunks · embeddings · jobs' },
  ],
}

export const dividers = {
  steel: {
    caption: 'Div 05 · Structural steel framing',
    statement: 'Built for the people who keep the job moving: superintendents, project engineers and PMs.',
  },
}

export const evaluation = {
  label: 'Evaluation',
  sheet: 'Q-001',
  headlineLines: ['Measured,', 'not claimed.'],
  badge: 'Targets — results published as we build',
  intro:
    'These are the metrics Plumbline will report, each against a baseline, on held-out data split by time. No numbers appear here until they come from a real evaluation run.',
  /** `target` is a design parameter fixed in advance (see DECISIONS.md), never a result. */
  metrics: [
    { name: 'Routing accuracy / macro-F1', compare: 'vs. a zero-shot LLM baseline', unit: '%' },
    { name: 'Conformal coverage', compare: 'router prediction sets, on holdout', unit: '%', target: '90% ± 2 pts' },
    { name: 'Time-to-close C-index', compare: 'vs. Kaplan–Meier by trade', unit: 'C-index' },
    { name: 'Integrated Brier score', compare: 'time-to-close curves, lower is better', unit: 'IBS' },
    { name: 'Slip-probability calibration', compare: 'Monte Carlo odds vs. realized slips', unit: 'ECE' },
    { name: 'Matcher recall@5', compare: 'RFI→activity, vs. embedding-only and rules', unit: '%' },
    { name: 'Citation precision', compare: 'on drafted RFI answers', unit: '%' },
    { name: 'Critical-path RFI recall', compare: 'on blocking RFIs', unit: '%' },
  ] as { name: string; compare: string; unit: string; target?: string }[],
  targetLabel: 'Target',
  pending: 'Pending',
}

export const roadmap = {
  label: 'Build log',
  sheet: 'G-001',
  headlineLines: ['Built in the open,', 'one milestone at a time.'],
  photoCaption: 'Div 06 · Wood framing',
  dashboardCta: 'Open the Build Dashboard',
  dashboardNote: 'Data quality, decisions, labelling and evals, regenerated from the repo with every milestone.',
  // Status for items with a milestone comes from docs/milestones.json via the build snapshot
  // (src/lib/snapshots.ts), so this list can't drift from the dashboard. `status` is only used
  // for the launch page itself, which predates the milestone plan.
  items: [
    { title: 'Launch page', detail: 'This page, deployed to GitHub Pages.', milestone: null, status: 'Shipped' as Status },
    { title: 'Foundations', detail: 'uv workspace, SQL migrations, CI against a real Postgres, and a hard budget guard on every Claude call.', milestone: 'M0' },
    { title: 'Data collection & cleaning', detail: 'Public bid packages (spec books, drawing sets, addenda with bidder Q&A) with usage terms recorded, a data-quality report, and synthetic RFI logs labeled as synthetic.', milestone: 'M1' },
    { title: 'Knowledge base', detail: 'Chunks by spec section and sheet in pgvector, with provenance on every chunk.', milestone: 'M2' },
    { title: 'Models', detail: 'Baselines first, then conformal trade routing and change-order risk with model cards.', milestone: 'M3' },
    { title: 'Survival models', detail: 'Time-to-close curves that handle still-open RFIs, scored against a Kaplan–Meier baseline.', milestone: 'M3' },
    { title: 'Schedule linkage', detail: 'XER / XML parsing, critical-path computation and float impact.', milestone: 'M4' },
    { title: 'Learned linking', detail: 'A ranker that matches RFIs to schedule activities, trained on hand-labeled links.', milestone: 'M4' },
    { title: 'Monte Carlo risk engine', detail: 'Slip probabilities per activity and a completion-date distribution per project.', milestone: 'M4' },
    { title: 'Agent', detail: 'Cited drafts, routing explanations and the weekly at-risk brief.', milestone: 'M5' },
    { title: 'App & live demo', detail: 'Next.js dashboard on Vercel. The Live Demo button turns on here.', milestone: 'M6' },
    { title: 'Production ML loop', detail: 'Feedback capture, weekly retraining with promotion gates, drift and coverage monitoring.', milestone: 'M7' },
  ] as { title: string; detail: string; milestone: string | null; status?: Status }[],
}

export const buildStatus = {
  label: 'Live build status',
  current: 'Next up',
  updated: 'Updated',
  cta: 'Build Dashboard',
  note: 'Counts from the real bid packages, regenerated from the repo.',
  app: {
    label: 'Product app',
    state: 'in development',
    detail: 'Inbox, spec and drawing viewer, and search on the real bid documents. The Live Demo opens when it deploys.',
  },
}

export const footer = {
  builtBy: 'Built by Ambarish',
  links: [
    { label: 'Portfolio', href: '#', placeholder: true }, // PLACEHOLDER: portfolio URL
    { label: 'LinkedIn', href: '#', placeholder: true }, // PLACEHOLDER: LinkedIn URL
    { label: 'GitHub', href: 'https://github.com/apatha32', placeholder: false },
  ],
  stack: ['Vercel', 'Next.js', 'Supabase', 'Postgres', 'pgvector', 'Railway', 'FastAPI', 'LightGBM', 'LangGraph'],
  creditsLead: 'Photography via Unsplash:',
  decisions: { label: 'Engineering decisions', href: 'https://github.com/apatha32/PlumbLine/blob/main/DECISIONS.md' },
  note: 'Plumbline is an independent portfolio project and is not affiliated with any construction company or software vendor.',
}

/** Real sources for any statistic used in the copy. Empty on purpose: the page currently makes no numeric claims. */
export const footnotes: { id: string; text: string; url: string }[] = []

/** Photo metadata. Keep in sync with scripts/images.mjs and IMAGE_CREDITS.md. */
export const images = {
  hero: {
    name: 'hero-crane',
    w: 2400,
    h: 2000,
    widths: [640, 1280, 1920],
    alt: 'Silhouettes of two tower cranes over a high-rise under construction at dusk.',
    credit: { photographer: 'Thomas Kinto', url: 'https://unsplash.com/photos/silhouette-of-crane-during-sunset-C3A6k6suDlU' },
  },
  steel: {
    name: 'steel-frame',
    w: 2400,
    h: 1350,
    widths: [640, 1280, 1920],
    alt: 'Looking up through a lattice of steel roof framing against a pale sky.',
    credit: { photographer: 'Roman Serdyuk', url: 'https://unsplash.com/photos/photo-of-gray-metal-structure-during-daytime-wFFw_xUTXOY' },
  },
  blueprints: {
    name: 'blueprints',
    w: 2400,
    h: 1615,
    widths: [480, 960, 1440],
    alt: 'Architectural floor plans on a table with drafting pencils, a metal ruler and a drawing tube.',
    credit: { photographer: 'Lucas Kepner', url: 'https://unsplash.com/photos/architectural-blueprints-with-drafting-tools-Yn8D5B8C-eY' },
  },
  concrete: {
    name: 'concrete-pour',
    w: 2400,
    h: 3601,
    widths: [480, 960, 1440],
    alt: 'A worker in rubber boots levels freshly poured concrete with a power screed.',
    credit: { photographer: 'Mélyna Côté', url: 'https://unsplash.com/photos/a-man-using-a-machine-to-pour-concrete-PdJL3BbMjeg' },
  },
  framer: {
    name: 'framer',
    w: 2400,
    h: 1600,
    widths: [640, 1280, 1920],
    alt: 'A framer in a hard hat walks the top plate of a timber wall frame, seen through the structure.',
    credit: { photographer: 'Josh Olalde', url: 'https://unsplash.com/photos/construction-worker-in-hard-hat-on-building-frame-X1P1_EDNnok' },
  },
} as const

export type ImageKey = keyof typeof images
