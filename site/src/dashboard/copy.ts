// Copy for the Build Dashboard. Numbers never live here: they come from the build snapshots
// (src/lib/snapshots.ts), which `uv run python -m plumbline.report export` writes from the repo.

export const dashNav = [
  { label: 'Milestones', href: '#milestones' },
  { label: 'Pipeline', href: '#pipeline' },
  { label: 'Issues', href: '#issues' },
  { label: 'Real vs synthetic', href: '#real-vs-synthetic' },
  { label: 'Labelling', href: '#labelling' },
  { label: 'Evals', href: '#evals' },
  { label: 'Decisions', href: '#decisions' },
  { label: 'Activity', href: '#activity' },
]

export const header = {
  eyebrow: 'Build Dashboard · lab notebook',
  lines: ['The build,', 'in the open.'],
  intro:
    'Everything Plumbline produces, as it is produced: milestones, data quality, the problems found in real documents, labelling, evaluations and every decision. Not the product: that arrives in M6.',
  source: 'Regenerated from the repo by',
  command: 'uv run python -m plumbline.report export',
  updated: 'Snapshot',
  commit: 'built from commit',
  current: 'Next milestone',
  launch: 'Launch page',
}

export const sections = {
  milestones: {
    index: '01',
    label: 'Milestones',
    sheet: 'D-101',
    lines: ['Eight milestones,', 'each with an exit check.'],
    intro: 'A milestone is done when its exit check passes and the evidence is linked. Nothing is marked done on intent.',
    exit: 'Exit check',
    evidence: 'Evidence',
    noEvidence: 'No evidence yet',
    adrs: 'Decisions',
  },
  pipeline: {
    index: '02',
    label: 'Data pipeline',
    sheet: 'D-201',
    lines: ['Four real bid packages,', 'page by page.'],
    intro:
      'Public bid documents from Washington State Parks: spec books, drawing sets and addenda. Each page is read from the PDF text layer when it has a usable one, and OCR’d with Tesseract when it does not.',
    real: 'Real data',
    pagesBy: 'Where each page’s text came from',
    coverage: 'Contents-page coverage',
    coverageHelp: 'Sections listed on each spec book’s own contents page that segmentation found in the book.',
    noContents: 'No contents page in this book',
    legend: { text: 'PDF text layer', ocr: 'OCR (Tesseract)', blank: 'Blank' },
  },
  redaction: {
    title: 'Personal data removed',
    body: 'Phone numbers and emails are replaced before any text reaches the database. The page counts and titles shown here carry none.',
    fixTitle: 'Caught and fixed',
  },
  issues: {
    index: '03',
    label: 'Data issues',
    sheet: 'D-301',
    lines: ['Problems found', 'in the real documents.'],
    intro:
      'Things the documents get wrong, or that our reading of them flags, each with the document and page. They are reported, not silently patched.',
    all: 'All',
    search: 'Search issues',
    type: 'Issue type',
    project: 'Project',
    page: 'Page',
    document: 'Document',
    detail: 'Detail',
    empty: 'No issues match these filters.',
  },
  split: {
    index: '04',
    label: 'Real vs synthetic',
    sheet: 'D-401',
    lines: ['Two kinds of data,', 'never in one chart.'],
    intro:
      'Real data comes from public documents. Synthetic RFI logs are generated on each real project’s structure to exercise the pipeline until real dated logs arrive.',
    realTab: 'Real',
    synthTab: 'Synthetic',
    banner: 'Synthetic — validates the pipeline, not real-world performance.',
  },
  labelling: {
    index: '05',
    label: 'Labelling',
    sheet: 'D-501',
    lines: ['Ground truth,', 'labelled blind.'],
    intro:
      'Claude pre-labels everything; only a hash of those labels is committed. The human labels the overlap set first, without seeing them, and agreement is measured from that.',
    agreement: 'Agreement (Cohen’s kappa on division)',
    pending: 'Pending blind labeling',
    sealed: 'Claude’s pre-labels are sealed: only their SHA-256 is in the repo.',
  },
  evals: {
    index: '06',
    label: 'Evals',
    sheet: 'D-601',
    lines: ['Every metric,', 'named before it is measured.'],
    intro:
      'Each metric has a baseline it must beat. Until a run produces a number, the card says so. No placeholder numbers, ever.',
    notYet: 'Not yet measured',
    arrives: 'Arrives in',
    target: 'Target',
    results: 'Results file',
  },
  decisions: {
    index: '07',
    label: 'Decisions',
    sheet: 'D-701',
    lines: ['Why each choice', 'was made.'],
    intro: 'Every architecture decision record, rendered from DECISIONS.md with the alternatives we turned down.',
    search: 'Search decisions',
    area: 'Area',
    status: 'Status',
    all: 'All',
    loading: 'Loading decisions…',
    empty: 'No decisions match.',
    source: 'Source: DECISIONS.md',
  },
  activity: {
    index: '08',
    label: 'Activity',
    sheet: 'D-801',
    lines: ['Commit by commit.'],
    intro: 'Recent commits, grouped by the milestone they belong to.',
  },
}
