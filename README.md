# Plumbline

![Status: in development](https://img.shields.io/badge/status-in%20development-FF6A13)
[![Deploy launch page](https://github.com/apatha32/PlumbLine/actions/workflows/deploy-site.yml/badge.svg)](https://github.com/apatha32/PlumbLine/actions/workflows/deploy-site.yml)

**Construction RFI copilot.** Plumbline ingests messy construction documents (scanned spec books, drawing
sets, RFI logs, submittal logs and schedules), cleans them into a structured project knowledge base, and
builds on that base:

1. **Trained ML models.** An RFI routing classifier (CSI MasterFormat division and responsible party)
   wrapped in conformal prediction, survival models for time-to-close, and a calibrated change-order risk flag.
2. **Schedule-impact layer.** A learned matcher links open RFIs to activities in Primavera P6 (XER) and
   MS Project (XML) schedules. A Monte Carlo engine then estimates how likely each activity is to slip,
   by how much, and which RFIs drive the risk.
3. **Cited AI agent.** Drafts RFI responses where every claim cites a spec section or drawing sheet,
   explains its routing decisions, and writes a weekly "open RFIs at risk" brief for the project manager.

**Launch page:** https://apatha32.github.io/PlumbLine/

> No results are published yet. Evaluation metrics will appear here and on the launch page only once they
> come from a real evaluation run.

## Planned architecture

```
            ┌──────────────────────┐
            │  Vercel              │  Next.js app: RFI inbox, draft review,
            │                      │  schedule-risk view, weekly PM brief
            └──────────┬───────────┘
                       │ queries · auth · files
            ┌──────────▼───────────┐
            │  Supabase            │  Postgres · pgvector · Storage · Auth
            └──────────▲───────────┘
                       │ chunks · embeddings · jobs
            ┌──────────┴───────────┐
            │  Railway             │  Python FastAPI workers: ingest & OCR,
            │                      │  ML training & inference, agent
            └──────────────────────┘
```

## Repository layout

| Path | What | Status |
| --- | --- | --- |
| [`site/`](site/) | Launch page (Vite, React, Tailwind, GSAP), deployed to GitHub Pages | Shipped |
| `web/` | Next.js dashboard on Vercel | Planned |
| `workers/` | FastAPI API/inference worker for Railway | In progress (M0) |
| `ml/` | `plumbline` package: data, models, schedule, agent, LLM budget guard | In progress (M0) |
| `supabase/` | Migrations and seed | In progress (M0) |

## Phase 2 scope: ML upgrades

The Phase 2 plan includes these five upgrades. Each has a Proposed ADR in [`DECISIONS.md`](DECISIONS.md).

| Upgrade | What it does | Why it matters | ADR |
| --- | --- | --- | --- |
| **Survival analysis for time-to-close** | Kaplan–Meier baseline, Cox PH (`lifelines`), XGBoost AFT and a random survival forest output a survival curve per RFI, plus median and P80 days | Open RFIs are right-censored. Regression either drops them or mislabels them, which biases predictions low | [007](DECISIONS.md#adr-007-model-rfi-resolution-time-as-survival-not-regression), [008](DECISIONS.md#adr-008-survival-model-family-cox-ph--gradient-boosted-aft) |
| **Monte Carlo schedule risk** | For ≥5,000 runs, samples RFI close dates from their curves, delays the linked activities and recomputes the CPM. Reports P(slip), median and P80 slip, the driving RFIs, and the completion-date distribution. Vectorized NumPy, under 10 s for 2,000 activities | Gives odds and attribution instead of a single point estimate | [009](DECISIONS.md#adr-009-monte-carlo-schedule-risk-simulation) |
| **Learned RFI→activity matcher** | Candidate generation (CSI, location, embeddings), then a LightGBM LambdaMART ranker over pair and graph features. Trained on 300+ hand-labelled links. GNN only as a stretch goal | Every downstream risk number depends on these links | [010](DECISIONS.md#adr-010-learned-ranker-for-rfiactivity-linking) |
| **Conformal trade routing** | Split conformal prediction sets at 90% coverage: auto-route when the set has one trade, shortlist for a human when it has more, escalate when it is empty or too large | A coverage guarantee instead of an arbitrary confidence threshold | [011](DECISIONS.md#adr-011-conformal-prediction-sets-for-the-trade-router) |
| **Production ML loop** | PM actions become `feedback_events`. Weekly retraining with promotion gates (frozen eval set plus a recent slice), a model registry, drift and coverage monitoring, CI evals on PRs, and a model-health page | Models improve from real use and never silently regress | [017](DECISIONS.md#adr-017-model-registry-in-supabase-postgres--storage) |

## Evaluation plan

Reported against baselines on time-based holdouts, with a project-grouped split as a secondary check
([ADR-016](DECISIONS.md#adr-016-time-based-splits-with-a-project-grouped-check)):

| Area | Metrics | Baseline |
| --- | --- | --- |
| Routing | Accuracy, macro-F1; conformal coverage (target 90% ± 2 pts), average set size, auto-route rate and accuracy | Zero-shot LLM; raw-softmax threshold |
| Time-to-close | Harrell's C-index, time-dependent AUC, integrated Brier score, calibration at 7/14/30 days | Kaplan–Meier by trade |
| Change-order risk | Reliability diagram, ECE | Uncalibrated scores |
| Schedule risk | Slip-probability calibration against realized slips; critical-path RFI recall | Deterministic CPM delay |
| Linking | Recall@5, MRR, precision@1 | Embedding-only; rules-only |
| Agent | Citation precision on drafted answers | — |

## Development

Requires [uv](https://docs.astral.sh/uv/) and `psql`.

```bash
uv sync                                   # Python 3.12 workspace: ml/ (plumbline) + workers/
cp .env.example .env                      # fill in Supabase and Claude settings
uv run ruff check . && uv run pyright     # lint + types
uv run pytest -q                          # unit tests (DB tests skip without a test database)

# DB tests: point at a disposable Postgres whose database name contains "test" (it gets wiped)
PLUMBLINE_TEST_DATABASE_URL=postgresql://localhost/plumbline_test uv run pytest -q

uv run uvicorn app.main:app --app-dir workers --reload   # API worker on :8000 (/health)
```

**Claude API spend is capped at $20/month.** Every call goes through `plumbline.llm.GuardedClaude`, which
reserves the worst-case cost before calling, pauses all calls at 80% until acknowledged, and logs real costs
to `llm_calls` ([ADR-022](DECISIONS.md#adr-022-reserve-then-settle-budget-guard-for-every-claude-call)).

## Ground rules

- No invented metrics, customers or data. Synthetic data is always labeled as synthetic.
- Data sources and their usage terms will be recorded in `DATA_SOURCES.md`.
- Every key technical choice is an ADR in [**`DECISIONS.md`**](DECISIONS.md) (engineering decisions), with
  the alternatives considered and the signal that would make us revisit it.

Photography credits: [`site/IMAGE_CREDITS.md`](site/IMAGE_CREDITS.md).
