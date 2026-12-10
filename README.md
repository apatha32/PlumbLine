# Plumbline

![Status: in development](https://img.shields.io/badge/status-in%20development-FF6A13)
[![Deploy launch page](https://github.com/apatha32/PlumbLine/actions/workflows/deploy-site.yml/badge.svg)](https://github.com/apatha32/PlumbLine/actions/workflows/deploy-site.yml)

**Construction RFI copilot.** Plumbline ingests messy construction documents (scanned spec books, drawing
sets, RFI logs, submittal logs and schedules), cleans them into a structured project knowledge base, and
builds on that base:

1. **Trained ML models.** An RFI routing classifier (CSI MasterFormat division and responsible party), a
   resolution-time regressor, and a change-order risk flag.
2. **Schedule-impact layer.** Links open RFIs to activities in Primavera P6 (XER) and MS Project (XML)
   schedules and flags the ones that will block critical-path work, and when.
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
| `workers/` | FastAPI workers on Railway | Planned |
| `ml/` | Training scripts, model cards, registry | Planned |
| `supabase/` | Migrations and seed | Planned |

## Evaluation plan

Reported against baselines on time-split held-out data:

- Routing accuracy / macro-F1 vs. a zero-shot LLM baseline
- Resolution-time MAE
- Citation precision on drafted answers
- Critical-path RFI recall

## Ground rules

- No invented metrics, customers or data. Synthetic data is always labeled as synthetic.
- Data sources and their usage terms will be recorded in `DATA_SOURCES.md`.
- Key technical choices are logged in [`DECISIONS.md`](DECISIONS.md).

Photography credits: [`site/IMAGE_CREDITS.md`](site/IMAGE_CREDITS.md).
