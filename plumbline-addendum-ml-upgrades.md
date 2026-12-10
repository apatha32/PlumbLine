# Plumbline — Addendum 1: ML Upgrades + DECISIONS.md

> Paste this into Claude Code in the same repo. It **extends** the original Plumbline prompt and does not replace it. Where this file conflicts with the original, this file wins.

---

## 1. Create `DECISIONS.md` now (before anything else)

Create `DECISIONS.md` at the repo root as an Architecture Decision Record (ADR) log. Keep it updated for the rest of the project: **every meaningful technical choice gets an entry in the same commit that implements it.** I will use this file to explain the project in FDE interviews, so it must read like a senior engineer's reasoning, not a changelog.

### Entry format (use exactly this structure)

```
## ADR-00X: <Decision title>
**Date:** YYYY-MM-DD   **Status:** Accepted | Superseded by ADR-00Y | Proposed
**Phase / Area:** Site | Data | ML | Schedule | Agent | App | Infra

### Context
What problem we faced, the constraints (data, cost, time, stack), and what forced a decision.

### Decision
What we chose, in one or two sentences.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Option A (chosen) | ... | — |
| Option B | ... | ... |
| Option C | ... | ... |

### Why this option wins
The specific reasons tied to OUR data and constraints, not generic pros.

### Trade-offs we accept
What we give up and the risks.

### Revisit when
The concrete signal that would make us change this decision (e.g., "> 1M chunks", "C-index < 0.70 on holdout").
```

### Rules

- At least 2 real alternatives per entry. Never use straw-man alternatives.
- Tie the reasoning to evidence where possible: a benchmark run, a metric, a data property (e.g., "40% of RFIs are still open → right-censored → regression is biased").
- When a decision changes, don't delete the old entry. Mark it **Superseded** and link the new one.
- Keep an index table at the top of the file: ADR number, title, status and area.

### Backfill these Phase 1 decisions immediately

1. Vite + React static site on GitHub Pages vs. Next.js on Vercel for the launch page
2. Framer Motion vs. GSAP + ScrollTrigger for animation (whichever was actually used, and why)
3. Lenis smooth scrolling vs. native scrolling
4. Self-hosted Unsplash/Pexels photography vs. AI-generated images vs. illustrations
5. Showing "target" metrics vs. no metrics on a pre-launch page
6. Monorepo (`/site`, `/web`, `/workers`, `/ml`, `/supabase`) vs. separate repos

### Seed these Phase 2 decisions (status: Proposed) and finalize them as we build

7. **Survival analysis vs. regression** for RFI resolution time (see section 2.1)
8. Cox PH + gradient-boosted AFT vs. deep survival models (DeepSurv) vs. random survival forests
9. **Monte Carlo schedule simulation** vs. deterministic critical-path delay vs. a single predicted delay number
10. Learned ranker vs. GNN vs. embedding similarity vs. rules for RFI→activity linking
11. **Conformal prediction** vs. raw softmax confidence vs. temperature scaling for router uncertainty
12. pgvector in Supabase vs. a dedicated vector database (Pinecone, Qdrant)
13. FastAPI workers on Railway vs. Vercel serverless functions for OCR, training and inference
14. LangGraph vs. a plain tool-calling loop vs. other agent frameworks
15. docTR vs. Tesseract vs. a cloud OCR API (Textract, Azure Document Intelligence)
16. Time-based train/test split vs. random split vs. project-grouped split
17. Model registry and retraining approach (MLflow vs. Supabase table + Storage vs. Weights & Biases)

---

## 2. Phase 2 ML upgrades (add to the Phase 2 plan)

These upgrades make Plumbline's ML more rigorous than a standard classification/regression project. Include all five in the Phase 2 plan you propose to me.

### 2.1 RFI resolution time as survival analysis (replaces the plain "resolution-time regressor")

- **Why:** open RFIs are right-censored, because their close date is unknown. Regression either drops them (biased toward fast RFIs) or mislabels them. Survival models use censored records correctly.
- **Models:**
  - Kaplan–Meier baseline by trade
  - Cox proportional hazards (`lifelines`)
  - Gradient-boosted AFT (XGBoost `survival:aft`)
  - Random survival forest (`scikit-survival`)
- **Features:**
  - trade / CSI division
  - responsible party
  - RFI text embeddings (reduced dimensionality)
  - number of referenced sheets and specs
  - project phase
  - submitter's history
  - day of week
  - current open-RFI backlog for that reviewer
- **Output:** a full time-to-close survival curve per RFI, plus median and P80 days.
- **Eval:**
  - Harrell's C-index
  - time-dependent AUC
  - integrated Brier score
  - calibration plots at 7, 14 and 30 days
  - all on a time-based holdout, compared against the Kaplan–Meier baseline
- Check the proportional-hazards assumption (Schoenfeld residuals) and document the result in an ADR.

### 2.2 Monte Carlo schedule-risk simulation (upgrades the schedule-impact layer)

- For each simulation run (N ≥ 5,000), sample each open RFI's resolution time from its survival curve.
- Delay the activities linked to that RFI until the sampled resolution plus a configurable lead time.
- Recompute the critical path (CPM forward/backward pass) on the activity graph.
- **Output per activity:**
  - P(slip)
  - median and P80 slip days
  - which RFIs drive the risk (rank RFIs by their contribution to slip, e.g., by re-running with each RFI resolved instantly)
- **Output per project:** the distribution of the projected completion date.
- Vectorize with NumPy; it must run in under 10s for a 2,000-activity schedule. Cache results and recompute when RFIs or the schedule change.
- **UI:** a risk heat strip on the schedule view, plus a statement like *"62% chance the Level 3 slab pour slips; median 6 days; driven by RFI-114, RFI-121."*

### 2.3 Learned RFI→activity matcher (upgrades schedule linkage)

- Build a graph whose nodes are RFIs, spec sections, drawing sheets and activities, with edges for references, same CSI division and same location/area.
- **Candidate generation:** shared spec section/CSI codes, location match, and embedding similarity (top-k).
- **Ranker:** LightGBM LambdaMART over pair features (embedding cosine, CSI match, location match, sheet overlap, date proximity, graph distance). A GNN link-prediction model (PyTorch Geometric) is an optional stretch goal, only if it beats the ranker.
- **Labels:** hand-label at least 300 RFI→activity links. Document the labeling guide in `/ml/labeling/README.md`.
- **Eval:** recall@5, MRR and precision@1 vs. an embedding-only baseline and a rules-only baseline.

### 2.4 Conformal prediction for the trade router (upgrades the routing classifier)

- Wrap the router in split conformal prediction (MAPIE or a custom implementation) to output **prediction sets** with guaranteed coverage (default 90%).
- **Routing logic:**
  - set size = 1 → auto-route
  - set size > 1 → suggest a shortlist and require human confirmation
  - set empty or too large → escalate to the PM
- **Eval:**
  - empirical coverage on the holdout (must be within ±2% of target)
  - average set size
  - auto-route rate
  - auto-route accuracy
  - comparison against a raw-softmax threshold baseline
- Apply the same idea to the change-order risk flag: report calibrated probabilities (reliability diagram, ECE) rather than raw scores.

### 2.5 Production ML loop

- **Feedback capture:** every PM action becomes a labeled event in Supabase (`feedback_events`). That includes accepting or changing a route, editing a drafted answer, confirming or rejecting an RFI→activity link, and closing an RFI.
- **Retraining:** a scheduled Railway job (weekly) retrains models on new labels. Promote a new model only if it beats the current one on the frozen eval set **and** on a recent-data slice.
- **Model registry:** store versioned artifacts, metrics, training-data snapshot hash and a model card (choose the tool in ADR-017).
- **Monitoring:**
  - input drift (PSI on key features, embedding centroid shift)
  - prediction drift
  - live accuracy from feedback
  - conformal coverage over time
  - an alert when thresholds are breached
- **CI evals:** a GitHub Actions job runs the full eval suite on every PR that touches `/ml` or `/workers`. It fails the PR on regressions beyond set tolerances and posts a metrics table as a PR comment.
- **Dashboard page** in the app: a model health view showing current versions, metrics over time, drift and coverage.

---

## 3. Update the launch page to match

- **Evaluation (planned)** section: replace "Resolution-time MAE" with the survival metrics (C-index, integrated Brier score). Add Monte Carlo slip-probability calibration, matcher recall@5 and conformal coverage. Keep them labeled **"Targets — results published as we build."**
- **What's inside** cards: mention survival modeling, Monte Carlo schedule risk, conformal routing and the feedback/retraining loop. Each gets one short line, no jargon walls.
- **Roadmap:** add milestones for "Survival models," "Monte Carlo risk engine," "Learned linking" and "Production ML loop."
- Link `DECISIONS.md` from the README and from the site footer ("Engineering decisions").
- Record the copy change in an ADR only if it changes a design decision. Copy-only edits don't need one.

---

## 4. Order of work right now

1. Create `DECISIONS.md` with the format, the index and the backfilled Phase 1 ADRs (1–6), plus the Proposed Phase 2 ADRs (7–17) with context and alternatives filled in.
2. Update the launch page content (section 3) and redeploy.
3. Update the README with the upgraded Phase 2 scope.
4. Stop and summarize the changes. **Do not start Phase 2 until I say "start Phase 2."** When I do, your Phase 2 plan must include sections 2.1–2.5.
