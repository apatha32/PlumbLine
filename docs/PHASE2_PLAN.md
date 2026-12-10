# Phase 2 plan: build the product

**Status:** Approved 2026-12-10, with the decisions in §8.
**Scope:** milestones M0–M7 below (your outline, plus an M0 for setup), then Phase 3 (launch).
**Covers:** repo structure, data model, data sources, milestone order, eval design, and addendum
sections 2.1–2.5.

---

## 0. The main risk, up front

The models need **RFIs with dates, trades and outcomes**. Construction-phase RFI logs are rarely
published. Spec books, drawings and bid-phase Q&A are published routinely. So the plan treats data in two
classes and never mixes them silently:

| Class | Where it comes from | What it can honestly support |
| --- | --- | --- |
| **Real** | Public bid documents: spec books, drawing sets, and addenda that answer bidder questions. Also any construction RFI logs found in public meeting packets or obtained through public records requests | Retrieval, citations, OCR and segmentation quality, trade routing (questions that reference spec sections give real division labels), and a small real survival set if dated logs are found |
| **Synthetic** | Generated RFIs, logs and schedules, grounded in the real spec sections of a real project | Exercising the survival, Monte Carlo and matcher pipelines end to end at realistic scale |

Rules:
- Every row carries `is_synthetic`.
- Every metric is reported separately for **real** and **synthetic**.
- The launch page only publishes real-data numbers as results. A synthetic number is labelled
  "pipeline check, synthetic data" wherever it appears.

If we can't find enough real dated RFI logs, the survival model's *real* evaluation will be small, and
we'll say so. That honesty is part of the pitch.

---

## 1. Repository structure

```
/site                  launch page (Phase 1, unchanged)
/web                   Next.js app (latest stable, App Router, TS, Tailwind), deployed on Vercel
/workers               FastAPI service + job runner on Railway
  app/                   HTTP API: enqueue jobs, health, model inference endpoints
  jobs/                  ingest, ocr, segment, embed, train, simulate, agent, retrain
/ml                    Python package `plumbline` (shared by workers and training)
  plumbline/
    data/                loaders, cleaning, normalization, quality report
    docs/                OCR, PDF parsing, spec segmentation, sheet index parsing
    kb/                  chunking, embeddings, hybrid retrieval
    models/              router (+ conformal), survival, co_risk, matcher
    schedule/            XER/XML parsers, CPM, Monte Carlo engine
    agent/               LangGraph graph, tools, citation checker
    registry/            model_versions read/write, promotion gates
    monitoring/          PSI, embedding drift, coverage tracking
  labeling/README.md     labelling guides (RFI→activity links, retrieval questions)
  cards/                 model cards (generated)
  notebooks/             exploration only; nothing a pipeline depends on
/evals                 frozen eval sets (manifests and hashes), eval runner, tolerances.yaml
/supabase              migrations/, seed/ (demo project), policies (RLS)
/data                  git-ignored raw and intermediate files; only manifests are committed
DATA_SOURCES.md        every source: URL, owner, terms, retrieval date, what we use it for
DECISIONS.md           ADRs (continues from ADR-019)
.env.example
```

Tooling:
- **Python:** Python 3.12, `uv` workspace, `ruff`, `pyright`, `pytest`.
- **Web:** `pnpm`, ESLint, `tsc`, Playwright smoke tests.
- **CI:** one workflow per area, with path filters, as in [ADR-006](../DECISIONS.md#adr-006-monorepo).

---

## 2. Data sources

Every source is checked for usage terms before anything is downloaded. Each one is recorded in
`DATA_SOURCES.md` with its URL, owner, terms, retrieval date and use. Where the terms are unclear, we
don't use the source.

| Need | Candidate sources (to verify in M1) | Notes |
| --- | --- | --- |
| Spec books (project manuals) | University capital-projects bid pages, public school district bid portals, state facilities agencies | Usually PDFs organized by CSI MasterFormat division. Often scanned, which gives the OCR work real material |
| Drawing sets | The same bid packages | Sheet index parsing by discipline prefix (A-, S-, M-, E-, P-) |
| Bid-phase RFI Q&A | Addenda in the same bid packages ("responses to bidder questions") | Real questions and answers, often referencing spec sections. These are the **main real source for routing and retrieval** |
| Construction-phase RFI logs with dates | Public board and committee meeting packets; public records requests to agencies | Rare. Records requests take weeks; see Decision D2 |
| Schedules (P6 XER / MS Project XML) | Public agency baseline schedules where published; otherwise synthetic schedules built over a real project's spec divisions | Real XER files are scarce. Synthetic schedules are labelled as such |
| Standards metadata | CSI MasterFormat numbering | We use section numbers as identifiers. MasterFormat titles are CSI's copyrighted content, so we store only titles that appear in the source documents themselves |

**Synthetic generator** (`/ml/plumbline/data/synthetic.py`):
- Generates RFIs from real spec sections and sheets of a real project.
- Draws open and close times from documented parametric assumptions, logged in an ADR.
- Puts schedule logic on real divisions.
- Is seeded and versioned. Every generated row is marked `is_synthetic` and tagged with the generator
  version.

---

## 3. Data model (Supabase Postgres)

Every row is scoped by `project_id` and protected by row-level security (RLS) per project. Vector
columns use pgvector with an HNSW index. Full-text search uses a `tsvector` column.

| Table | Key columns | Purpose |
| --- | --- | --- |
| `projects` | name, owner_org, is_synthetic, is_demo | One construction project |
| `sources` | name, url, terms_summary, retrieved_at | Mirrors DATA_SOURCES.md |
| `documents` | project_id, source_id, kind (spec_book, drawing_set, addendum, rfi_log, schedule), revision, storage_path, sha256, pages, is_synthetic | Raw files in Storage |
| `pages` | document_id, page_no, text, ocr_engine, ocr_confidence | Page-level text |
| `spec_sections` | project_id, document_id, csi_number, division, title, page_start, page_end | Output of segmentation |
| `sheets` | project_id, document_id, sheet_number, discipline, title, page_no | Output of sheet index parsing |
| `chunks` | document_id, spec_section_id?, sheet_id?, page_start, page_end, text, embedding vector, tsv | KB units with provenance |
| `rfis` | project_id, number, subject, question, answer, opened_at, closed_at, status, submitted_by, responsible_party, csi_division, trade, is_synthetic, source_ref | Cleaned RFIs; `closed_at` is null when the RFI is still open (censored) |
| `rfi_references` | rfi_id, spec_section_id?, sheet_id? | Spec sections and sheets an RFI references |
| `schedules`, `activities`, `activity_links` | data_date; code, name, wbs, location, dates, duration, float, csi_codes; pred, succ, type, lag | Parsed XER/XML and the logic network |
| `rfi_activity_links` | rfi_id, activity_id, origin (label or predicted), score, labeled_by | Ground-truth labels and predicted links |
| `predictions` | rfi_id, model_version_id, kind (route, survival, co_risk), payload jsonb | Prediction sets, survival curves, probabilities |
| `risk_runs`, `activity_risk` | n_runs, params, completion_dist; p_slip, median_slip, p80_slip, drivers | Monte Carlo outputs (cached) |
| `drafts` | rfi_id, body, citations jsonb, status (draft, approved, rejected), approved_by | Agent output; nothing is "sent" without approval |
| `feedback_events` | user_id, kind, rfi_id, payload | Every PM action becomes a label (§2.5) |
| `model_versions` | name, version, status (candidate, production, retired), metrics, data_hash, artifact_path, card_path | The model registry ([ADR-017](../DECISIONS.md#adr-017-model-registry-in-supabase-postgres--storage)) |
| `monitoring_metrics` | model_version_id, metric, window, value | Drift, live accuracy, conformal coverage |
| `jobs` | kind, status, payload, error, timestamps | Work queue between Vercel and Railway |
| `llm_calls` | model, purpose, input/output/cache tokens, cost_usd, job_id, created_at | Every Claude call and its cost; feeds the budget guard and the spend chart ([D1](#d1-claude-api-with-a-20month-hard-cap)) |
| `data_quality_reports` | document or batch, before/after counts, issues jsonb | M1 exit artifact |

---

## 4. Milestones

Each milestone ends with an **exit check**, an ADR update and a build-log entry on the site. Status chips
on the launch page move as the milestones do.

**M0: Foundations.**
- Monorepo layout, `uv` workspace, and CI (lint, type-check, tests). The Next.js app and its `pnpm`
  workspace arrive in M6.
- The LLM budget guard and `llm_calls` table (D1), and the job queue table.
- First Supabase migrations, `.env.example`, a seed-script skeleton, structured JSON logging.
- *Exit:* CI is green on an empty pipeline; migrations apply cleanly to a fresh database.

**M1: Data foundation.**
- Source hunt and terms check, and `DATA_SOURCES.md`.
- Ingestion: PDF text layer first (pypdfium2, [ADR-029](../DECISIONS.md#adr-029-pypdfium2-for-pdf-text-and-rendering-not-pymupdf); the plan first named PyMuPDF), OCR fallback for pages with no text layer. The OCR engine is chosen by
  measured character error rate (CER) on about 30 hand-transcribed pages
  ([ADR-015](../DECISIONS.md#adr-015-ocr-engine-chosen-by-measured-error-rate)).
- Spec segmentation by MasterFormat number, sheet index parsing.
- Cleaning: de-duplication (exact and near-duplicate), trade-name normalization map, date repair.
- Synthetic generator v1.
- *Exit:* a cleaned dataset plus a data-quality report with before/after counts and the issues found,
  split real vs. synthetic.

**M2: Knowledge base.**
- Chunk by spec section and drawing sheet; embeddings in pgvector; provenance on every chunk.
- Hybrid retrieval: vector plus full-text, fused with reciprocal-rank fusion.
- *Exit:* recall@5 and MRR on a labelled set of at least 100 questions, built from real addendum Q&A
  where the answer cites a section. Reported against vector-only and BM25-only baselines.

**M3: Core models.** The details are in §5.1–5.3.
- Router with conformal sets.
- Survival models.
- Change-order risk flag with calibration.
- *Exit:* every model beats its baseline on the time-based holdout, with metrics and model cards in the
  registry and the ADRs finalized (007, 008, 011, 016).

**M4: Schedule layer.**
- XER and MS Project XML parsers; CPM forward and backward pass.
- Label about 300 RFI→activity links; train the matcher.
- Build the Monte Carlo engine.
- *Exit:* matcher recall@5, MRR and precision@1 against two baselines; simulation runs in under 10 s for
  2,000 activities and 5,000 runs (benchmark checked in CI); ADRs 009 and 010 finalized.

**M5: Agent.**
- A LangGraph graph: retrieve → predict → schedule lookup → draft → citation check (reject and retry on
  uncited claims) → human approval interrupt.
- The weekly PM brief.
- *Exit:* citation precision measured on a frozen set; 0 uncited claims reach the approval step (tested).

**M6: App.**
- Next.js on Vercel: RFI inbox (predicted trade with set size, close-date P50/P80, risk), draft review
  with citations opened in place, schedule-risk heat strip, weekly brief, model-health page.
- Supabase Auth with projects per user.
- *Exit:* a Playwright test runs the full flow on the demo project: upload → route → draft → approve →
  risk view.

**M7: Production ML loop.**
- `feedback_events` from every PM action.
- A weekly retrain job on Railway.
- Promotion gates: the frozen eval set *and* a recent slice must both improve.
- Drift monitors: PSI and embedding centroid shift, plus coverage over time.
- An eval job in CI that comments a metrics table on PRs touching `/ml` or `/workers`.
- *Exit:* one full retrain → evaluate → promote cycle, demonstrated and recorded.

**Phase 3: Launch** (after M7).
- Seed a public demo project and deploy.
- Flip the Live Demo button.
- Replace the targets on the site with real results.
- Record a 60–90 s demo video and polish the README.

---

## 5. ML design (addendum 2.1–2.5)

### 5.1 Survival models for time-to-close ([ADR-007](../DECISIONS.md#adr-007-model-rfi-resolution-time-as-survival-not-regression), [008](../DECISIONS.md#adr-008-survival-model-family-cox-ph--gradient-boosted-aft))

**Models:**
- Kaplan–Meier by trade (baseline)
- Cox PH (`lifelines`)
- XGBoost `survival:aft`
- Random survival forest (`scikit-survival`, benchmark only)

**Features:**
- trade / CSI division and responsible party
- RFI text embedding, reduced to about 16 dimensions with PCA (fitted on training data only)
- counts of referenced sheets and specs
- project phase
- submitter history (expanding-window stats, no future data)
- day of week
- the reviewer's open-RFI backlog at creation time

**Output:** a survival curve per RFI, plus median and P80 days to close.

**Evaluation:**
- Harrell's C-index, time-dependent AUC and integrated Brier score
- calibration at 7, 14 and 30 days
- a Schoenfeld residual check of the proportional-hazards assumption, recorded in ADR-008

### 5.2 Monte Carlo schedule risk ([ADR-009](../DECISIONS.md#adr-009-monte-carlo-schedule-risk-simulation))

**Simulation:**
- Sample close dates for open RFIs from their curves, by inverse transform on the discretized curve,
  with N ≥ 5,000 runs.
- Hold linked activities until the sampled close date plus a configurable lead time.
- Run CPM vectorized across runs: iterate activities in topological order, one NumPy operation per
  activity over all runs.

**Outputs:**
- P(slip) per activity, plus median and P80 slip days
- the project completion-date distribution
- driver RFIs: re-run with each candidate RFI resolved instantly, limited to RFIs upstream of at-risk
  activities

**Caching:** keyed on hashes of the schedule, the links and the curves.

### 5.3 Learned RFI→activity matcher ([ADR-010](../DECISIONS.md#adr-010-learned-ranker-for-rfiactivity-linking))

**Graph:** nodes are RFIs, spec sections, sheets and activities.

**Candidates:** shared CSI code, location match, and embedding top-k, unioned.

**Ranker:** LightGBM LambdaMART on pair features:
- cosine similarity, CSI match, location match, sheet overlap
- date proximity, graph distance

**Labels:**
- at least 300 hand-labelled links, following `/ml/labeling/README.md`
- inter-rater agreement checked on a 50-link overlap, if you can label a subset too

**Stretch:** a GNN link predictor, only if it beats the ranker.

### 5.4 Conformal routing ([ADR-011](../DECISIONS.md#adr-011-conformal-prediction-sets-for-the-trade-router))

**Router:**
- LightGBM over TF-IDF plus embedding features.
- Split conformal at α = 0.10, with an adaptive prediction sets (APS) score.
- The calibration slice is the period just before the test window.

**Routing policy:**
- set size 1: auto-route
- 2–3 trades: shortlist for a human
- empty, or 4 or more: escalate to the PM

**Evaluation:**
- coverage (target 90% ± 2 pts), average set size, auto-route rate and auto-route accuracy
- baselines: a raw-softmax threshold and a zero-shot LLM
- for the change-order flag: isotonic calibration, with a reliability diagram and ECE

### 5.5 Production ML loop ([ADR-017](../DECISIONS.md#adr-017-model-registry-in-supabase-postgres--storage))

**Feedback events:**
- accepting or changing a route
- editing a draft (the diff is stored)
- confirming or rejecting a link
- closing an RFI

**Weekly retrain:**
- train candidate models on the new labels
- promote a candidate only if it beats production on the frozen eval set *and* on the last-30-days
  slice, within the tolerances in `/evals/tolerances.yaml`

**Monitoring:**
- PSI on key features and embedding centroid drift
- live accuracy from feedback, and rolling conformal coverage
- an alert row when a threshold is breached

---

## 6. Evaluation design

- **Splits:** time-based holdout as the primary split, plus a leave-one-project-out check
  ([ADR-016](../DECISIONS.md#adr-016-time-based-splits-with-a-project-grouped-check)). Calibration slices
  come before the test window. No random splits.
- **Frozen eval sets:** versioned in `/evals` by manifest and content hash. Changing one requires an ADR
  entry.
- **Reporting:** every metric is reported with its baseline, the dataset hash, and real/synthetic split.
  It is published to the launch page only from real data.
- **CI:** fast evals on PRs, full evals on merge to `main`. A regression beyond tolerance fails the PR.

| Area | Metrics | Baselines |
| --- | --- | --- |
| Retrieval | recall@5, MRR | vector-only, BM25-only |
| Routing | accuracy, macro-F1, coverage, average set size, auto-route rate and accuracy | zero-shot LLM, softmax threshold |
| Time-to-close | C-index, time-dependent AUC, integrated Brier score, calibration at 7/14/30 days | Kaplan–Meier by trade |
| Change-order risk | ECE, reliability diagram, PR-AUC | uncalibrated scores |
| Linking | recall@5, MRR, precision@1 | embedding-only, rules-only |
| Schedule risk | slip calibration, critical-path RFI recall, runtime | deterministic CPM delay |
| Agent | citation precision, uncited-claim rejection rate | retrieval-only draft without the gate |

---

## 7. New ADRs this phase will add

| ADR | Topic | Lands with |
| --- | --- | --- |
| 020 | Real vs. synthetic data split and reporting | Plan approval |
| 021 | M0 foundations: workspaces, migrations, CI, logging | M0 |
| 022 | LLM budget guard and cost logging ($20/month cap) | M0 |
| 023 | Compute placement within the Railway $5 plan | M0 |
| 024 | Embedding model: local `bge-small-en-v1.5` vs. a paid embedding API | M2 |
| 025 | Synthetic data generator design and its parametric assumptions | M1 |
| 026 | Job queue: Postgres `jobs` table vs. a dedicated queue | M0/M5 |
| 027 | Hybrid retrieval with RRF vs. vector-only | M2 |
| 028 | Labelling protocol: pre-labels, blind overlap, agreement | M1 |

---

## 8. Decisions (approved 2026-12-10)

### D1. Claude API with a $20/month hard cap

**Budget:**
- The cap covers development and the live demo together.
- Every call is logged to `llm_calls`: model, input, output, cache-read and cache-write tokens, cost in
  USD, purpose, and the job or request that made it.
- A budget guard checks month-to-date spend **before** each call. At 80% ($16) it stops **all** calls
  and warns you. Calls resume only after you acknowledge for that month (`LLM_BUDGET_ACK_80=<YYYY-MM>`),
  and they stop for good at 100% ($20). The guard also reserves the call's worst-case cost first, so a
  single call can't jump past a threshold.

**Models:**
- The cheapest tier is for bulk work: the zero-shot routing baseline, pre-labelling and eval runs.
- A stronger tier is used only for drafting RFI answers.

**Cost control:**
- Prompt caching on the repeated spec context.
- The model health page shows monthly spend against the cap.
- The public demo serves precomputed outputs. Any live path is rate-limited per visitor and per day, and
  always goes through the same budget guard.

### D2. Public records requests

- Three requests, one each to a state DOT, a school district and a university. You review and send them
  this week.
- Narrow scope: closed construction-phase RFI logs with submitted and answered dates, for one or two
  completed projects, as spreadsheet exports if available.
- Tracked in `data/records_requests.md` (agency, date sent, status).
- **Nothing blocks on them.** If they don't arrive, the real-data survival evaluation is labelled
  "limited", and we say so.

### D3. Railway within the $5 plan

- Training, Monte Carlo batches and evals run locally or in GitHub Actions.
- Railway hosts only the API/inference worker and the weekly scheduled job, with sleep or scale-to-zero
  where available.
- I warn you before anything would push the bill past about $10/month.

### D4. Labelling protocol

- I pre-label everything, and you review the pre-labels.
- **The 50-item overlap set is labelled by you first, blind,** before you see my labels.
- Agreement is reported as Cohen's kappa for categorical labels (trade, CSI division) and % agreement for
  links (top-1 match, plus overlap of the top-5 sets).
- The labelling guide for each task is written and committed before you start that task.
