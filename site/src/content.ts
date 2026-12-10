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
    { id: 'models', code: 'ML', title: 'ML models', detail: 'Trade routing, resolution-time regression and change-order risk, trained on time-split data.' },
    { id: 'agent', code: 'AG', title: 'Agent', detail: 'Drafts responses where every claim cites a spec section or drawing sheet.' },
    { id: 'brief', code: 'PM', title: 'PM brief', detail: 'A weekly list of open RFIs at risk, ranked by what they block on the schedule.' },
  ],
}

export const features = {
  label: "What's inside",
  sheet: 'S-201',
  headlineLines: ['Four layers,', 'one source of truth.'],
  photoCaption: 'Div 03 · Cast-in-place concrete',
  items: [
    {
      code: '01',
      title: 'Document ingestion & cleaning',
      body: 'OCR for scanned pages, PDF parsing, spec segmentation by MasterFormat number, drawing index parsing by discipline prefix, and a data-quality report for every load.',
      tags: ['docTR / Tesseract', 'PyMuPDF', 'CSI MasterFormat'],
    },
    {
      code: '02',
      title: 'ML models',
      body: 'A routing classifier for CSI division and responsible party, a resolution-time regressor, and a change-order risk flag. Each ships with a model card and a baseline comparison.',
      tags: ['scikit-learn', 'LightGBM', 'Time-based splits'],
    },
    {
      code: '03',
      title: 'Schedule-impact layer',
      body: 'Links open RFIs to activities in Primavera P6 XER and MS Project XML files, computes float impact, and flags the ones that will block critical-path work and when.',
      tags: ['P6 XER', 'MS Project XML', 'Critical path'],
    },
    {
      code: '04',
      title: 'Cited AI agent',
      body: 'Drafts RFI responses and explains its routing. Claims without a supporting chunk are rejected, and a human approves anything before it is sent.',
      tags: ['LangGraph', 'pgvector retrieval', 'Human in the loop'],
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
      items: ['Postgres', 'pgvector', 'Storage', 'Auth'],
    },
    {
      id: 'railway',
      name: 'Railway',
      role: 'Python workers (FastAPI)',
      items: ['Ingest & OCR', 'ML training & inference', 'Agent'],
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
  metrics: [
    { name: 'Routing accuracy / macro-F1', compare: 'vs. a zero-shot LLM baseline', unit: '%' },
    { name: 'Resolution-time MAE', compare: 'vs. a median-by-trade baseline', unit: 'days' },
    { name: 'Citation precision', compare: 'on drafted RFI answers', unit: '%' },
    { name: 'Critical-path RFI recall', compare: 'on blocking RFIs', unit: '%' },
  ],
  pending: 'Pending',
}

export const roadmap = {
  label: 'Build log',
  sheet: 'G-001',
  headlineLines: ['Built in the open,', 'one milestone at a time.'],
  photoCaption: 'Div 06 · Wood framing',
  items: [
    { title: 'Launch page', detail: 'This page, deployed to GitHub Pages.', status: 'Shipped' as Status },
    { title: 'Data collection & cleaning', detail: 'Public RFI logs, spec books and drawing sets, with usage terms recorded and synthetic data labeled.', status: 'Planned' as Status },
    { title: 'Knowledge base', detail: 'Chunks by spec section and sheet in pgvector, with provenance on every chunk.', status: 'Planned' as Status },
    { title: 'Models', detail: 'Baselines first, then routing, resolution time and change-order risk with model cards.', status: 'Planned' as Status },
    { title: 'Schedule linkage', detail: 'XER / XML parsing, RFI-to-activity matching and float impact.', status: 'Planned' as Status },
    { title: 'Agent', detail: 'Cited drafts, routing explanations and the weekly at-risk brief.', status: 'Planned' as Status },
    { title: 'App & live demo', detail: 'Next.js dashboard on Vercel. The Live Demo button turns on here.', status: 'Planned' as Status },
  ],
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
