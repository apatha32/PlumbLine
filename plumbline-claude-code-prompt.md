# Claude Code Prompt — Plumbline (Construction RFI Copilot)

> Paste everything below into Claude Code at the root of an empty repo.
> "Plumbline" is a working name. Find-and-replace it if you choose another.

---

## Role and context

You are a senior full-stack + ML engineer helping me build **Plumbline**, a production-grade construction intelligence platform. It is a flagship portfolio project for Forward Deployed Engineer roles, inspired by Trunk Tools, so it must look and behave like something a general contractor would actually pay for.

**What Plumbline does:**
Plumbline ingests messy construction documents (scanned spec books, drawing sets, RFI logs, submittal logs, and schedules) and cleans them into a structured project knowledge base. On top of that base:

1. **Trained ML models**
   - **RFI routing classifier.** Predicts the discipline/trade (CSI MasterFormat division) and the responsible party for each new RFI.
   - **Resolution-time regressor.** Predicts how many days an RFI will take to close.
   - **Change-order risk flag.** Predicts which RFIs are likely to turn into cost or schedule changes.
2. **Schedule-impact layer.** Links open RFIs to scheduled activities (Primavera P6 XER / MS Project XML) and flags which RFIs will block work on the critical path and when.
3. **AI agent.** Drafts RFI responses with citations to exact spec sections and drawing sheets, explains its routing decision, and writes a weekly "open RFIs at risk" brief for the project manager.

**Stack (fixed):**
- Vercel: Next.js app (Phase 2)
- Supabase: Postgres, pgvector, Storage, Auth
- Railway: Python FastAPI workers for ingestion, OCR, model training and inference, and the agent
- GitHub Pages: launch page (Phase 1)

Work in **two phases**. **Do Phase 1 only, then stop and wait for my go-ahead before starting Phase 2.**

---

## PHASE 1 — Launch page on GitHub Pages

Goal: a polished, animated single-page site that announces what we are building **before** the product exists. I will post it publicly (LinkedIn, GitHub), so it must look professional.

### Design direction

- **Style:** Mondragon-inspired (the Framer template), combined with a monolithic, monochrome feel and Apple-style "liquid glass" accents.
  - Large confident type, generous whitespace, and a near-black / off-white palette with a single accent color (safety orange `#FF6A13` or blueprint blue `#2F6BFF`; pick one and use it sparingly).
  - Glass panels use backdrop blur, subtle 1px inner borders, soft specular highlights and low-opacity fills. They are for cards and the nav only, not everywhere.
  - Construction motif: a faint blueprint grid and drafting linework (dimension lines, section markers, sheet-number labels like `A-101`, `S-201`) used as decorative structure, never clip-art.
- **Real imagery:** use real construction photography, not illustrations or AI-generated images.
  - Subjects: active job sites, steel framing, concrete pours, cranes at dusk, a superintendent reviewing drawings on a tablet, rolled blueprints on a site table.
  - Source only from free-license libraries (Unsplash or Pexels). Record each photo's URL, photographer and license in `site/IMAGE_CREDITS.md` and in a small credits line in the footer.
  - Treat images to match the monochrome look: grayscale or duotone with the accent color, subtle grain, and dark gradient overlays so text stays readable. Glass panels can sit over photos to show off the blur.
  - Use them in the hero background (slow Ken Burns pan, or parallax on scroll), as full-bleed section dividers between "The problem" and "How it works", and as masked image reveals (clip-path wipe on scroll).
  - Performance: download and self-host the files (no hotlinking). Serve AVIF/WebP at responsive sizes with `srcset`, lazy-load everything below the fold, and keep the hero image under 250KB. Every image needs descriptive alt text.
- **Typography:** one strong grotesk (Inter Tight, Geist, or similar from Google Fonts) and a mono font for labels and data (JetBrains Mono / Geist Mono).
- **Motion (professional, not flashy):**
  - Lenis smooth scrolling.
  - Scroll-triggered reveals with staggered text lines, using masked line-by-line headline reveals.
  - A hero animation of a blueprint grid that "draws" itself in with SVG stroke-dashoffset, then document cards (spec page, RFI, schedule bar) float into a glass panel.
  - Pipeline section: an animated flow **Messy docs → Clean & structure → ML models → Agent → PM brief**, with data "packets" moving along the lines as you scroll (scroll-scrubbed).
  - Subtle hover states on buttons and cards: magnetic buttons, gentle tilt, and glass highlight follow.
  - Respect `prefers-reduced-motion`: disable scroll-scrub and parallax and keep simple fades.
  - Target 60fps. Animate transform and opacity only.

### Tech for the page

- Vite + React + TypeScript + Tailwind CSS
- Framer Motion (or GSAP + ScrollTrigger if you need scroll-scrubbing), plus Lenis
- Deploy with a GitHub Actions workflow to GitHub Pages. Set the Vite `base` correctly for `/<repo-name>/`.
- Keep the page in `/site` so the product code can live alongside it later.

### Page sections (in order)

1. **Nav (glass, sticky):** wordmark, section links, and a GitHub button.
2. **Hero:**
   - Headline idea: *"Every RFI answered. Every delay seen coming."*
   - Subhead: one sentence on turning messy construction documents into answers, predictions and schedule-risk alerts.
   - Buttons:
     - **View on GitHub** (live link)
     - **Live Demo — Coming Soon**: visibly disabled, with a small "In development" pill and a tooltip.
     - **Follow the build** (anchor to the build log)
3. **The problem:** RFIs scattered across emails, PDFs and spreadsheets, answers buried in 1,000-page spec books, and open RFIs silently delaying the schedule. Use 3 concise glass cards. **No invented statistics.** If a stat is used, it must come from a real cited source with a footnote link; otherwise use qualitative copy.
4. **How it works:** the animated pipeline (see Motion).
5. **What's inside:** 4 feature cards.
   - Document ingestion & cleaning
   - ML models (routing, resolution time, change-order risk)
   - Schedule-impact layer
   - Cited AI agent
6. **Architecture:** a clean diagram of Vercel ↔ Supabase (Postgres, pgvector, Storage) ↔ Railway workers (ingest/OCR, ML, agent). Build it with SVG plus glass, and animate the connections on scroll.
7. **Evaluation (planned):** show the metrics we will report, clearly labeled **"Targets — results published as we build"**.
   - Routing accuracy / macro-F1 vs. a zero-shot LLM baseline
   - Resolution-time MAE
   - Citation precision on drafted answers
   - Critical-path RFI recall

   **Do not show fake numbers.**
8. **Roadmap / Build log:** a timeline of milestones, with status chips (Planned / In progress / Shipped).
   - Data collection & cleaning
   - Knowledge base
   - Models
   - Schedule linkage
   - Agent
   - App & live demo
9. **Footer:** built by Ambarish (link placeholders for portfolio, LinkedIn and GitHub), plus the tech stack listed in mono.

### Quality bar

- Fully responsive; test at 375px, 768px and 1440px. No horizontal scroll on mobile.
- Lighthouse: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95.
- Semantic HTML, alt text, visible focus states, and AA contrast.
- Open Graph and Twitter card meta, plus a generated OG image (1200×630) in the same visual style, so the LinkedIn preview looks good.
- Favicon from the wordmark.
- All copy lives in one `content.ts` file so I can edit it easily.

### Phase 1 deliverables

- `/site` source, the GitHub Actions deploy workflow, and a root `README.md` with:
  - a project overview
  - the "status: in development" badge
  - a link to the Pages site
  - the planned architecture
- When done, tell me:
  - the exact steps to enable Pages in the repo settings
  - the final URL format
  - anything I need to fill in (links, accent color choice)
- Then **stop**.

---

## PHASE 2 — Build the product (only after I say "start Phase 2")

Before writing any code, propose a written plan and wait for my approval. The plan should cover the repo structure, data model, data sources, milestone order and eval design.

### Planned shape

**Monorepo**
- `/site` (Phase 1)
- `/web` (Next.js on Vercel)
- `/workers` (FastAPI on Railway)
- `/ml` (training notebooks/scripts and model registry)
- `/supabase` (migrations, seed)

**1. Data: start messy, on purpose**
- Find real public sources: public-agency construction RFI logs, spec books and drawing sets (e.g., state DOTs, public school districts and universities publish bid documents). Verify each source's usage terms and record it in `DATA_SOURCES.md`.
- Synthetic data may augment the real data but **must be labeled as synthetic** everywhere it is used.
- Cleaning steps:
  - OCR for scanned pages (docTR or Tesseract)
  - PDF parsing (PyMuPDF)
  - spec-section segmentation by CSI MasterFormat number
  - drawing sheet-index parsing by discipline prefix
  - de-duplication
  - trade-name normalization
  - date repair
  - a data-quality report (before/after counts and issues found)

**2. Knowledge base:** chunk by spec section and sheet, store embeddings in pgvector, and keep provenance (document, page, section) on every chunk.

**3. Models:** a scikit-learn / LightGBM baseline first.
- Time-based train/test splits (no leakage).
- Compare against a zero-shot LLM baseline.
- Track experiments and save model cards.

**4. Schedule linkage:**
- Parse XER / MS Project XML.
- Match RFIs to activities (spec section ↔ activity codes, location, and text similarity).
- Compute float impact and flag critical-path blockers.

**5. Agent:** LangGraph, with tool calls for retrieval, model predictions and schedule lookups.
- Every claim in a drafted answer cites a chunk; uncited claims are rejected.
- Human-in-the-loop approval before anything is "sent."

**6. App:** Next.js dashboard.
- RFI inbox with predicted trade, ETA and risk
- Draft-answer review screen with citations
- Schedule-risk view
- Weekly PM brief
- Supabase Auth, multi-project support

**7. Ops:**
- CI (lint, type-check, tests)
- An eval suite that runs in CI
- Structured logging
- `.env.example`
- Seed script

**When the app is live:** switch the launch page's **Live Demo** button from "Coming Soon" to the real Vercel URL and update the roadmap chips.

### Working rules (both phases)

- Small, reviewable commits with clear messages.
- Never invent metrics, customers or data. Placeholders must be obviously placeholders.
- Ask me before adding paid services or new infrastructure.
- Keep a `DECISIONS.md` log of key technical choices and why. I will use it to explain the project in FDE interviews.
