# Engineering decisions

Architecture Decision Records (ADRs) for Plumbline. Every meaningful technical choice gets an entry in
the same commit that implements it. Entries are never deleted: when a decision changes, the old entry is
marked **Superseded** and links to its replacement.

**Proposed** entries are the Phase 2 plan. They will be finalized, with evidence from real runs, as the
work lands. Until then, any threshold in them is a target we committed to in advance, not a measured result.

## Index

| ADR | Title | Status | Area |
| --- | --- | --- | --- |
| [001](#adr-001-vite--react-static-site-on-github-pages-for-the-launch-page) | Vite + React static site on GitHub Pages for the launch page | Accepted | Site |
| [002](#adr-002-gsap--scrolltrigger-for-animation) | GSAP + ScrollTrigger for animation | Accepted | Site |
| [003](#adr-003-lenis-smooth-scrolling-off-under-reduced-motion) | Lenis smooth scrolling, off under reduced motion | Accepted | Site |
| [004](#adr-004-self-hosted-real-photography-processed-at-build-time) | Self-hosted real photography, processed at build time | Accepted | Site |
| [005](#adr-005-name-the-metrics-publish-no-numbers-before-launch) | Name the metrics, publish no numbers before launch | Accepted | Site |
| [006](#adr-006-monorepo) | Monorepo | Accepted | Infra |
| [007](#adr-007-model-rfi-resolution-time-as-survival-not-regression) | Model RFI resolution time as survival, not regression | Proposed | ML |
| [008](#adr-008-survival-model-family-cox-ph--gradient-boosted-aft) | Survival model family: Cox PH + gradient-boosted AFT | Proposed | ML |
| [009](#adr-009-monte-carlo-schedule-risk-simulation) | Monte Carlo schedule-risk simulation | Proposed | Schedule |
| [010](#adr-010-learned-ranker-for-rfiactivity-linking) | Learned ranker for RFI→activity linking | Proposed | Schedule |
| [011](#adr-011-conformal-prediction-sets-for-the-trade-router) | Conformal prediction sets for the trade router | Proposed | ML |
| [012](#adr-012-pgvector-in-supabase-for-retrieval) | pgvector in Supabase for retrieval | Proposed | Data |
| [013](#adr-013-fastapi-workers-on-railway-for-heavy-compute) | FastAPI workers on Railway for heavy compute | Proposed | Infra |
| [014](#adr-014-langgraph-for-the-agent) | LangGraph for the agent | Proposed | Agent |
| [015](#adr-015-ocr-engine-chosen-by-measured-error-rate) | OCR engine chosen by measured error rate | Accepted | Data |
| [016](#adr-016-time-based-splits-with-a-project-grouped-check) | Time-based splits, with a project-grouped check | Proposed | ML |
| [017](#adr-017-model-registry-in-supabase-postgres--storage) | Model registry in Supabase (Postgres + Storage) | Proposed | Infra |
| [018](#adr-018-static-grain-tile-instead-of-an-svg-noise-filter) | Static grain tile instead of an SVG noise filter | Accepted | Site |
| [019](#adr-019-one-accent-colour-with-a-separate-text-shade-for-light-backgrounds) | One accent colour, with a separate text shade for light backgrounds | Accepted | Site |
| [020](#adr-020-real-and-synthetic-data-are-separate-classes-reported-separately) | Real and synthetic data are separate classes, reported separately | Accepted | Data |
| [021](#adr-021-m0-foundations-uv-workspace-plain-sql-migrations-ci-against-a-real-postgres) | M0 foundations: uv workspace, plain SQL migrations, CI against a real Postgres | Accepted | Infra |
| [022](#adr-022-reserve-then-settle-budget-guard-for-every-claude-call) | Reserve-then-settle budget guard for every Claude call | Accepted | Infra |
| [023](#adr-023-railway-runs-only-the-api-worker-and-the-weekly-job) | Railway runs only the API worker and the weekly job | Accepted | Infra |
| [025](#adr-025-synthetic-rfi-logs-on-real-project-structure-with-stated-assumptions) | Synthetic RFI logs on real project structure, with stated assumptions | Accepted | Data |
| [026](#adr-026-postgres-jobs-table-with-skip-locked-as-the-work-queue) | Postgres `jobs` table with SKIP LOCKED as the work queue | Accepted | Infra |
| [028](#adr-028-labelling-protocol-blind-overlap-first-sealed-pre-labels) | Labelling protocol: blind overlap first, sealed pre-labels | Accepted | Data |
| [029](#adr-029-pypdfium2-for-pdf-text-and-rendering-not-pymupdf) | pypdfium2 for PDF text and rendering, not PyMuPDF | Accepted | Data |
| [030](#adr-030-build-snapshots-as-committed-json-not-a-live-database-read) | Build snapshots as committed JSON, not a live database read | Accepted | Site |
| [031](#adr-031-the-build-dashboard-lives-in-the-launch-site) | The Build Dashboard lives in the launch site | Accepted | Site |
| [032](#adr-032-hand-built-charts-no-chart-library) | Hand-built charts, no chart library | Accepted | Site |
| [033](#adr-033-product-app-shell-ahead-of-m2-m5) | Product app shell ahead of M2-M5 | Accepted | App |
| [034](#adr-034-app-reads-through-rls-with-the-publishable-key-invited-members-only) | App reads through RLS with the publishable key, invited members only | Accepted | App |
| [035](#adr-035-redacted-page-images-published-fail-closed) | Redacted page images, published fail-closed | Accepted | Data |

Numbers 024 (embedding model, M2) and 027 (hybrid retrieval, M2) are reserved in
[docs/PHASE2_PLAN.md](docs/PHASE2_PLAN.md) section 7. Each is written in the commit that implements it.
Entries appear in the order they were decided, not by number.

---

## ADR-001: Vite + React static site on GitHub Pages for the launch page
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site

### Context
The launch page has to exist before the product does, cost nothing to host, and be postable on LinkedIn
and GitHub. It is fully static: no auth, no data, no server. The product app (Phase 2) will be Next.js on
Vercel, so the question was whether the launch page should already live there.

### Decision
Build the launch page as a Vite + React + TypeScript + Tailwind single-page site in `/site`, deployed to
GitHub Pages by a GitHub Actions workflow.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Vite + React on GitHub Pages (chosen) | Free, static, deploys from the repo, fast builds, no vendor coupling to the app | — |
| Next.js on Vercel | Same framework as the future app; one deploy target | Couples a static marketing page to the app's deploy and env; SSR/ISR features unused; the page would churn whenever the app's Next config changes |
| Plain HTML/CSS/JS | Smallest possible payload | Scroll choreography, a copy file and reusable components get messy fast without a component model and types |

### Why this option wins
Nothing on the page needs a server, and Pages hosting is free and lives next to the code. Keeping `/site`
independent means the app can be rebuilt or redeployed without touching the public page.

### Trade-offs we accept
- React adds runtime JS: about 132 KB gzipped with GSAP and Lenis. Lighthouse still scores 94 on mobile
  and 100 on desktop.
- The site must handle the `/<repo>/` base path. CI sets `BASE_PATH` from the repository name, so a rename
  doesn't break asset URLs.
- Fonts are self-hosted via Fontsource. That removes a render-blocking request to Google Fonts, but we now
  ship the font files ourselves.

### Revisit when
The page needs dynamic data (e.g., live eval numbers pulled from Supabase) or must share components with
`/web`. At that point, move it into the Next.js app as a static route.

---

## ADR-002: GSAP + ScrollTrigger for animation
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site

### Context
The page needs:
- a load timeline: the blueprint grid draws itself in, then the headline lines, then the document cards
  float into a glass panel
- a pinned, scroll-scrubbed pipeline with data packets moving along a track
- one-shot reveals, parallax and image wipes

The target is 60 fps, animating transform and opacity only.

### Decision
Use GSAP with ScrollTrigger for all scroll and timeline animation. Wrap it in small React hooks
(`useGsap`, `useMagnetic`, `useTilt`) that scope and revert animations on unmount.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| GSAP + ScrollTrigger (chosen) | First-class pinning and scrub, precise timelines, `matchMedia` for per-breakpoint setups | — |
| Framer Motion | Idiomatic React, declarative variants | Pinning and scrubbed multi-element choreography need hand-rolled scroll math; sequencing across components is awkward |
| CSS scroll-driven animations | Zero JS, runs off the main thread | Browser support is still uneven, and there is no pinning; we'd need a JS fallback anyway |

### Why this option wins
The pipeline section is the centrepiece. It is pinned on desktop and runs on a vertical track on mobile,
with node activation driven by scroll progress. ScrollTrigger handles that directly. `gsap.matchMedia`
gives clean, separate setups for the horizontal and vertical layouts.

### Trade-offs we accept
- A ~70 KB dependency.
- Imperative animation code sits beside declarative React, so cleanup must be disciplined (`gsap.context`).
- Two exceptions to the transform/opacity rule. The hero grid and the architecture wires draw once with
  `stroke-dashoffset`; that is a one-time cost, not a per-frame one. Image "wipes" stay compliant by scaling
  a cover panel instead of animating `clip-path`.

### Revisit when
CSS scroll-driven animations reach broad support (Safari included) and can replace the pin with a
`position: sticky` pattern. The page could then drop most of its animation JS.

---

## ADR-003: Lenis smooth scrolling, off under reduced motion
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site

### Context
Scrubbed animations look jittery with native wheel scrolling on many mice, because a wheel moves in coarse
steps. The design direction asked for the smooth, weighted feel of the reference sites.

### Decision
Use Lenis, driven from GSAP's ticker so ScrollTrigger and the scroll position share one clock. Disable it
entirely when `prefers-reduced-motion` is set.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Lenis on GSAP's ticker (chosen) | Small, keeps native scrollbars and accessibility, plays well with ScrollTrigger | — |
| Native scrolling | No dependency; the scroll behaviour users expect | Scrubbed packets jump between wheel steps; the pipeline reads as choppy |
| GSAP ScrollSmoother | Tight GSAP integration, built-in parallax | Wraps content in transformed containers, which complicates `position: fixed` (the glass nav) and anchor links |

### Why this option wins
Lenis smooths the scroll position, not the DOM. Fixed elements, anchors (with an 88 px offset for the
nav) and keyboard scrolling keep working. Turning it off under reduced motion costs one line.

### Trade-offs we accept
- Some users dislike scroll inertia.
- Touch devices get native scrolling regardless.
- It is one more moving part in debugging scroll bugs.

### Revisit when
User feedback says the inertia feels wrong, or a browser update makes Lenis fight native smooth scrolling.

---

## ADR-004: Self-hosted real photography, processed at build time
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site

### Context
The audience is general contractors and the people hiring for field-facing engineering roles. They spot
fake job sites instantly. The images also had to fit a monochrome look and the performance budget: hero
under 250 KB, with responsive sizes.

### Decision
Use real construction photos from Unsplash, under the Unsplash License, credited in `IMAGE_CREDITS.md` and
in the footer. `scripts/images.mjs` downloads them once and writes grayscale, contrast-adjusted AVIF and
WebP at three widths. The outputs are committed, so CI never touches the network.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Real Unsplash photos, self-hosted (chosen) | Credible, free licence, controllable size and treatment | — |
| AI-generated images | Exact compositions on demand | Construction details (rebar, crane rigging, PPE) come out subtly wrong, which undermines credibility with this exact audience |
| Illustrations / 3D renders | Fully on-brand | Read as generic SaaS and lose the "this is a real job site" signal |
| Hotlinking from the Unsplash CDN | No asset pipeline | No control over the treatment or caching, and a third-party request on every view |

### Why this option wins
- The cropped hero AVIF is about 38 KB at 1920 px, well under the 250 KB budget.
- Grayscale plus a CSS duotone wash makes five different photographers read as one visual system.
- Committed outputs keep builds reproducible.

### Trade-offs we accept
- About 1.5 MB of binaries in the repo.
- Photos can't be re-treated without the cached originals; `npm run images` refetches them.
- We dropped one strong candidate (workers reviewing plans on a tablet) because the workers wore a real
  company's logo. A launch page shouldn't imply an affiliation.

### Revisit when
We have our own site photography, or a licence change on any listed photo. Re-check the links before each
public post.

---

## ADR-005: Name the metrics, publish no numbers before launch
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site

### Context
A pre-launch page is tempting to fill with impressive numbers. Any number shown now would be invented,
and a technical reviewer would see through it immediately.

### Decision
The Evaluation section lists the exact metrics and baselines we will report. Every result slot shows "—"
and "Pending", under a "Targets — results published as we build" badge. The only figures shown are design
parameters we commit to in advance, labelled as targets: for example, 90% conformal coverage
([ADR-011](#adr-011-conformal-prediction-sets-for-the-trade-router)). The hero's product mock-up is labelled
"Illustrative preview · not real project data".

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Metric names + baselines, empty results (chosen) | Shows evaluation rigour now; nothing to retract later | — |
| No evaluation section until results exist | Simplest and also honest | Loses the strongest signal for ML roles: we decided how we'd be judged before building |
| Illustrative or "expected" numbers | Looks finished | Indistinguishable from fabrication to a reader, and against the project's ground rules |

### Why this option wins
Committing to metrics and baselines up front is itself a credible claim: it shows we won't cherry-pick
after the fact. The empty slots become a public to-do list.

### Trade-offs we accept
The section looks unfinished until results land. The "Pending" design leans into that deliberately.

### Revisit when
The first real eval run is published. Each slot then gets its number, its baseline, the dataset snapshot
and a link to the run.

---

## ADR-006: Monorepo
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Infra

### Context
Plumbline will have:
- a launch page (`/site`)
- a Next.js app (`/web`)
- Python workers (`/workers`)
- ML training and a registry (`/ml`)
- database migrations (`/supabase`)

They share a schema and an eval suite, and they are built by one person.

### Decision
Keep everything in one repository, with per-folder toolchains. CI workflows are scoped by path filters,
e.g. the Pages deploy only runs on `site/**`, and ML evals will only run on `ml/**` and `workers/**`.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Monorepo with path-filtered CI (chosen) | Atomic changes across schema, workers and app; one place for ADRs and evals | — |
| Separate repos per service | Independent histories and permissions | Schema changes need coordinated PRs across repos; reviewers can't see the whole system in one place |
| Monorepo with Turborepo/Nx | Task caching and a dependency graph | Mixed JS + Python makes the JS-centric tooling pay off less; added config for a single developer |

### Why this option wins
The riskiest changes cross boundaries: a migration plus the worker that writes the table plus the app
screen that reads it. One PR keeps them reviewable together. It also gives an interviewer a single link.

### Trade-offs we accept
- Two package ecosystems (npm and Python) in one repo.
- CI has to stay disciplined about path filters to keep runs fast.

### Revisit when
A second contributor owns a service independently, or CI time on unrelated changes exceeds ~10 minutes.
Then consider Turborepo or splitting out `/site`.

---

## ADR-007: Model RFI resolution time as survival, not regression
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** ML

### Context
At any snapshot of an RFI log, some RFIs are still open. Their true time-to-close is unknown; we only know
it exceeds their current age. That is right-censoring. The share of open RFIs will be measured per source
and recorded in `DATA_SOURCES.md`. Censoring hits hardest on recent RFIs, which are exactly the ones a
time-based test set ([ADR-016](#adr-016-time-based-splits-with-a-project-grouped-check)) is made of.

### Decision
Predict a full time-to-close survival curve per RFI, and report the median and P80 days. Plain regression
is not used for resolution time.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Survival analysis (proposed) | Uses censored records correctly; outputs a distribution, which the Monte Carlo engine needs | — |
| Regression on closed RFIs only | Simple, familiar metrics (MAE) | Dropping open RFIs keeps only the fast ones, which biases predictions low, worst for the slow RFIs that matter |
| Regression with open RFIs labelled at current age | Keeps all rows | Treats a lower bound as the truth, which again biases low |
| Classification into buckets (≤7 / ≤14 / ≤30 days) | Easy to explain | Still censored for young RFIs, and it throws away the distribution shape |

### Why this option wins
The question users actually ask is "how likely is this closed by the pour date?" That is a survival-curve
question. [ADR-009](#adr-009-monte-carlo-schedule-risk-simulation) also needs per-RFI distributions to
sample from, and only survival models produce them natively.

### Trade-offs we accept
- Less familiar metrics: C-index, time-dependent AUC and integrated Brier score replace MAE.
- More modelling assumptions to check.
- The launch page and README now report survival metrics instead of MAE.

### Revisit when
A dataset turns out to have negligible censoring (under 5% open at snapshot). Even then, keep survival for
the Monte Carlo engine, and report MAE on closed RFIs as a secondary number.

---

## ADR-008: Survival model family: Cox PH + gradient-boosted AFT
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** ML

### Context
The features are mostly tabular:
- trade / CSI division and responsible party
- referenced sheet and spec counts
- project phase
- submitter history and reviewer backlog
- day of week
- reduced-dimension text embeddings

The dataset is likely in the thousands of RFIs, not millions. We need a model that is interpretable
enough to explain to a PM and strong enough to beat a Kaplan–Meier-by-trade baseline.

### Decision
Use a Kaplan–Meier-by-trade baseline, Cox proportional hazards (`lifelines`) as the interpretable model,
and XGBoost `survival:aft` as the main candidate. A random survival forest (`scikit-survival`) runs as a
benchmark. All are compared on C-index, time-dependent AUC, integrated Brier score and calibration at
7/14/30 days, on the time-based holdout.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Cox PH + gradient-boosted AFT, RSF benchmark (proposed) | Interpretable hazard ratios plus a strong non-linear model; both fast to train | — |
| DeepSurv / deep survival models | Can learn from raw text end to end | Data-hungry, harder to calibrate and explain; small tabular data rarely favours deep models |
| Random survival forest as the primary model | Non-linear, no PH assumption | Slow and memory-heavy at prediction time; curves are step functions; kept as a benchmark only |

### Why this option wins
Cox gives hazard ratios we can put in front of a PM, e.g. "structural RFIs close slower". AFT boosting
handles interactions and doesn't need proportional hazards. Running both against the KM baseline shows
whether the complexity earns its keep.

### Trade-offs we accept
- Cox assumes proportional hazards. We will test it with Schoenfeld residuals and record the result here.
- AFT assumes a parametric error distribution (normal, logistic or extreme), which will be chosen on validation data.

### Revisit when
- Schoenfeld tests reject PH on key covariates (p < 0.05). Then stratify Cox by those covariates or rely on AFT.
- AFT fails to beat KM-by-trade by at least 0.03 C-index on the holdout. Then the features, not the model,
  are the problem.
- The dataset passes ~50k RFIs and text clearly dominates. Then deep models become worth trying.

---

## ADR-009: Monte Carlo schedule-risk simulation
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** Schedule

### Context
A PM needs to know which activities will slip, how likely that is, and which RFIs are to blame. Resolution
times are uncertain ([ADR-007](#adr-007-model-rfi-resolution-time-as-survival-not-regression)), and delays
propagate through the schedule's logic in non-linear ways, because the critical path can shift.

### Decision
For N ≥ 5,000 runs:
1. Sample each open RFI's close date from its survival curve.
2. Hold the linked activities until that date plus a configurable lead time.
3. Recompute the CPM forward and backward pass.

Per activity, report P(slip), median and P80 slip days, and the driving RFIs. Drivers are ranked by the
reduction in slip when each RFI is resolved instantly. Per project, report the distribution of the
completion date.

The runs are vectorized in NumPy: iterate activities in topological order, with each step operating on all
N runs at once. The budget is under 10 s for a 2,000-activity schedule. Results are cached and recomputed
when RFIs or the schedule change.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Monte Carlo over survival curves with CPM (proposed) | Captures uncertainty and critical-path shifts; gives probabilities and attribution | — |
| Deterministic CPM with point-estimate delays | Simple and fast; matches how schedulers already think | One number hides the tail risk; when two RFIs threaten the same path, the interaction disappears |
| A single predicted-delay number per activity (direct ML) | No schedule logic needed | Ignores the network; can't explain why; needs labelled slip data we don't have |

### Why this option wins
"62% chance the Level 3 slab pour slips; median 6 days; driven by RFI-114, RFI-121" is actionable and
explainable. A point estimate can't produce that sentence. Driver attribution falls naturally out of
re-running with an RFI removed.

### Trade-offs we accept
- Compute cost and caching complexity.
- Attribution by "resolve instantly" re-runs costs one simulation per driver candidate, so it is limited to
  the RFIs linked upstream of at-risk activities.
- Results are only as good as the RFI→activity links
  ([ADR-010](#adr-010-learned-ranker-for-rfiactivity-linking)) and the curves.

### Revisit when
- Runtime exceeds 10 s at 2,000 activities. Then move to Numba or a sparse-matrix formulation.
- Slip-probability calibration (reliability diagram on realized slips) is off by more than 10 points in any decile.

---

## ADR-010: Learned ranker for RFI→activity linking
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** Schedule

### Context
Schedules rarely reference RFIs, and RFIs rarely name activity IDs. The link has to be inferred from spec
sections, CSI codes, locations, drawing sheets, dates and text. Every downstream risk number depends on
these links.

### Decision
1. **Candidate generation:** shared spec section or CSI codes, location match, and embedding top-k.
2. **Ranking:** LightGBM LambdaMART over pair features: embedding cosine, CSI match, location match, sheet
   overlap, date proximity, and graph distance in an RFI–spec–sheet–activity graph.
3. **Labels:** at least 300 hand-labelled links, following `/ml/labeling/README.md`.
4. **Evaluation:** recall@5, MRR and precision@1, against embedding-only and rules-only baselines.

A GNN link predictor is a stretch goal, adopted only if it beats the ranker.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Candidate generation + LambdaMART ranker (proposed) | Combines every signal; works with a few hundred labels; feature importances explain matches | — |
| Rules only (CSI + location match) | Transparent, no labels needed | Brittle with inconsistent activity naming and codes; can't rank many partial matches |
| Embedding similarity only | No labels, handles free text | Ignores the structured signals (CSI, location, dates) that disambiguate similar text |
| GNN link prediction (PyTorch Geometric) | Uses graph structure directly | Needs more labels and tuning than we'll have; harder to explain; kept as a stretch goal |

### Why this option wins
The ranker uses the rules and the embeddings as features, so it can't do worse than either baseline
without the eval showing it. It is also the most label-efficient learned option.

### Trade-offs we accept
- Labelling 300+ links is manual work.
- Labels are project-specific, so generalization to new projects must be checked with a project-grouped
  split ([ADR-016](#adr-016-time-based-splits-with-a-project-grouped-check)).

### Revisit when
- The GNN beats the ranker on recall@5 by more than 3 points on the holdout.
- The ranker fails to beat embedding-only on recall@5. Then the labels or features are wrong.

---

## ADR-011: Conformal prediction sets for the trade router
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** ML

### Context
A wrong auto-route sends an RFI to the wrong party and costs days. The router has to know when it doesn't
know. Raw classifier confidences are not reliable probabilities, and a threshold on them carries no
coverage guarantee.

### Decision
Wrap the router in split conformal prediction (MAPIE or a custom implementation), targeting 90% coverage.
- Set size 1: auto-route.
- Set size above 1: show a shortlist and require human confirmation.
- Empty or overly large set: escalate to the PM.

Report empirical coverage (it must be within ±2 points of target), average set size, auto-route rate and
auto-route accuracy, against a raw-softmax-threshold baseline. For the change-order risk flag, report
calibrated probabilities instead, with a reliability diagram and ECE.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Split conformal prediction sets (proposed) | Distribution-free coverage guarantee; maps directly to auto / shortlist / escalate | — |
| Raw softmax threshold | Trivial to implement | No guarantee; thresholds drift as the model changes; overconfident on unfamiliar text |
| Temperature scaling | Better-calibrated probabilities from one parameter | Improves calibration on average but gives no per-decision coverage; complementary, not a replacement |

### Why this option wins
The product decision (auto vs. human) needs a guarantee we can state to a customer: "when we auto-route,
the right trade is in the set at least 90% of the time." Conformal gives that, under exchangeability.

### Trade-offs we accept
- Coverage holds only when the calibration and live data are exchangeable. Drift over time breaks that, so
  coverage is monitored live ([ADR-017](#adr-017-model-registry-in-supabase-postgres--storage), §2.5).
- Coverage is marginal, so rare trades can be under-covered.

### Revisit when
- Rolling-window coverage moves more than 2 points from target. Then move to adaptive conformal inference
  or recalibrate on a recent window.
- Per-trade coverage for any trade with ≥50 examples falls below 80%. Then use Mondrian
  (class-conditional) conformal.

---

## ADR-012: pgvector in Supabase for retrieval
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** Data

### Context
The agent retrieves chunks of spec sections and drawing sheets, with provenance (document, page, section).
Retrieval often needs relational filters such as project, CSI division and document revision, and
row-level security per project. Supabase is already in the stack.

### Decision
Store embeddings in pgvector, in the same Postgres database as the chunks and their provenance, using an
HNSW index. Run hybrid retrieval (vector plus Postgres full-text) in SQL.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| pgvector in Supabase (proposed) | One database; joins and RLS on provenance; no extra service or bill | — |
| Pinecone | Managed, scales far beyond our needs | A paid external service; metadata filtering and auth live separately from our relational data; must ask before adding paid services |
| Qdrant (self-hosted or cloud) | Fast, strong filtering | New infrastructure to run and sync; duplicates data already in Postgres |

### Why this option wins
Citation integrity depends on provenance, and keeping vectors next to it means one transaction and one
security model. Per-project corpora (a spec book plus a drawing set) are far below the scale where a
dedicated vector database pays off.

### Trade-offs we accept
- Fewer vector-specific features.
- Index builds and recall tuning (`ef_search`) are on us.
- Vector load shares the database with the app.

### Revisit when
The corpus passes ~1M chunks, or p95 retrieval latency exceeds 200 ms after index tuning.

---

## ADR-013: FastAPI workers on Railway for heavy compute
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** Infra

### Context
OCR on scanned spec books, model training, Monte Carlo simulation and agent runs are long-running and
memory-heavy. They depend on large Python libraries: docTR/PyTorch, LightGBM, XGBoost, scikit-survival.

### Decision
Run them as Python FastAPI workers on Railway, with jobs queued through Supabase. The Next.js app on
Vercel only reads results and enqueues work.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| FastAPI workers on Railway (proposed) | Long-running processes, any Python dependency, simple container deploys | — |
| Vercel serverless functions | Same platform as the app | Execution-time and bundle-size limits don't fit OCR or training; Python ML dependencies are heavy |
| Supabase Edge Functions | Close to the data | Deno/TypeScript runtime, so no Python ML stack; short execution limits |
| GPU platforms (e.g., Modal) | Fast OCR and embedding throughput | A paid service and new infrastructure; we must ask first; unnecessary until CPU throughput is measured |

### Why this option wins
It is the only option that runs the full Python ML stack without fighting time limits, while keeping the
web app thin and fast.

### Trade-offs we accept
- A second platform to operate.
- A queue and job-status table to build.
- Cold workers add latency to the first job.

### Revisit when
OCR throughput on CPU can't process a typical spec book within an hour. Then propose a GPU option, with
its cost, for approval.

---

## ADR-014: LangGraph for the agent
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** Agent

### Context
The agent's workflow has explicit stages:
1. Retrieve.
2. Call the model predictions and the schedule lookup.
3. Draft.
4. Check that every claim cites a chunk, and reject uncited claims.
5. Pause for human approval before anything is "sent".

That needs branching, retries and a durable pause.

### Decision
Build the agent as a LangGraph state graph, with checkpointing and an interrupt for human approval.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| LangGraph (proposed) | Explicit state machine; checkpoints; built-in interrupts for human-in-the-loop | — |
| A plain tool-calling loop | Fewest dependencies; easiest to read | Citation-check retries, approval pauses and resumable state all have to be hand-built |
| Other frameworks (CrewAI, LlamaIndex agents) | Quick multi-agent or RAG scaffolds | Optimized for autonomy and multi-agent patterns, not a strict, auditable pipeline with a hard citation gate |

### Why this option wins
The citation gate and the human-approval pause are product requirements, not nice-to-haves. Modelling them
as explicit graph nodes makes them testable and visible in traces.

### Trade-offs we accept
- A framework dependency with a fast-moving API.
- Some boilerplate compared with a simple loop.

### Revisit when
The graph collapses to a linear chain with no branches or interrupts in practice. Then replace it with a
plain loop.

---

## ADR-015: OCR engine chosen by measured error rate
**Date:** 2026-12-10 (measured and accepted 2026-12-11)   **Status:** Accepted
**Phase / Area:** Data

### Context
Public spec books and drawing sets are often scans. Errors in section numbers (e.g., "05 12 00") or sheet
IDs (e.g., "S-201") break segmentation and citations downstream. In our first four projects, 207 of 2,764
pages have no usable text layer:
- about 150 are a state stormwater manual printed to images (clean)
- the rest are real scans: sign-in sheets, lab chain-of-custody forms, certificates
- one more addendum page from another project has a text layer of junk, from a broken font mapping

### Decision
**Tesseract 5** (`--psm 1`, with orientation detection) is the OCR engine for pages with no usable text
layer. docTR stays as an optional extra (`uv sync --extra ocr`) so the comparison can be re-run.

The comparison was measured on 32 pages ([evals/ocr/manifest.json](evals/ocr/manifest.json), results in
[evals/ocr/results.json](evals/ocr/results.json)), in two sets:
- **Set A, 28 pages.** Born-digital pages, rendered and degraded like office scans: skew, blur, noise,
  JPEG. Their own text layer is the exact ground truth.
- **Set B, 4 pages.** Real image-only pages, transcribed by Claude from page images. **No person has
  verified them yet.** This replaces the plan's "hand-transcribed" sample, and says so.

| Set | Engine | CER | Word F1 | Section/sheet IDs found | s/page |
|---|---|---|---|---|---|
| A, spec pages (20) | Tesseract | 0.085 | 0.969 | 18/18 | 1.8 |
| A, spec pages (20) | docTR (fast_base + crnn_vgg16_bn) | 0.066 | 0.976 | 18/18 | 17.9 |
| A, drawing sheets (8) | Tesseract | 0.650 | 0.658 | 11/15 | 4.6 |
| A, drawing sheets (8) | docTR | 0.756 | 0.386 | 7/15 | 8.5 |
| B, real image-only pages (4) | Tesseract | 0.008 | 0.972 | n/a | 1.6 |
| B, real image-only pages (4) | docTR | 0.055 | 0.971 | n/a | 26.8 |

CER is inflated on multi-column pages because reading order differs from the text layer. Word F1 is
blind to order, so it is the fairer text measure here.

The degradation is seeded (`degrade(image, seed)`), so a re-run reproduces these pages exactly. A first
run used Pillow's noise generator, which ignores the seed. Its drawing numbers differed (Tesseract 9/15
IDs), but the decision did not. Timings are on one laptop CPU, with other work running, so read them as
ratios, not absolutes.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Tesseract (chosen) | Ties docTR on identifiers in spec text; better on drawings and on the real pages; about 10x faster on CPU; no PyTorch | Slightly higher CER on degraded spec pages (0.085 vs 0.066) |
| docTR | Best CER on degraded spec pages | About 10x slower; PyTorch makes worker images much larger; worse on drawings and on the real pages |
| Cloud OCR (Amazon Textract, Azure Document Intelligence) | Strong layout and table extraction | Paid per page; sends documents to a third party; needs approval; not needed at this error level |

### Why this option wins
For what Plumbline needs from OCR (section numbers and words for retrieval), the two engines tie on
spec text. Tesseract is ahead everywhere else and far cheaper to run.

### Trade-offs we accept
- About 2 points of CER on degraded spec pages.
- OCR'd drawings are poor for both engines: Tesseract finds 11 of 15 sheet IDs, docTR 7. Only 4 of 276 drawing pages lack a text
  layer, so sheet IDs come from the text layer (ADR-029), not OCR.
- Set B is small and its transcriptions are unverified until a person checks them.

### Revisit when
- A source arrives whose drawings are scans.
- Set B transcriptions are verified and disagree with these numbers.
- Retrieval misses (M2) trace back to OCR'd pages.

---

## ADR-016: Time-based splits, with a project-grouped check
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** ML

### Context
In production, models predict on future RFIs, trained on past ones. RFI logs carry strong temporal and
project structure: reviewers change, the project phase shifts, and threads get duplicated. Random splits
leak the future and near-duplicates into training.

### Decision
All headline metrics use a time-based split: train on RFIs created before a cutoff, test on RFIs after it.
A secondary project-grouped split (leave-one-project-out) measures generalization to a new project.
Conformal calibration uses a slice just before the test window.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Time-based primary + project-grouped secondary (proposed) | Matches deployment; exposes cold-start performance on new projects | — |
| Random split | Maximizes training data; standard | Leaks future information and duplicate threads; inflates every metric |
| Project-grouped only | Tests new-project generalization | Ignores temporal drift within a project, which is the common case |

### Why this option wins
It is the only setup where the numbers we publish predict what a user will see. Reporting both splits
separates "works on this job" from "works on a new job".

### Trade-offs we accept
- Less training data than a random split.
- Holdout labels are more censored ([ADR-007](#adr-007-model-rfi-resolution-time-as-survival-not-regression)).
- Results vary with the cutoff choice, so we will report more than one cutoff.

### Revisit when
Never for the primary split. The cutoff and window sizes are revisited when the data spans more than two years.

---

## ADR-017: Model registry in Supabase (Postgres + Storage)
**Date:** 2026-12-10   **Status:** Proposed
**Phase / Area:** Infra

### Context
The production loop (weekly retraining, promotion gates, monitoring, the model-health page) needs
versioned artifacts, metrics, training-data snapshot hashes and model cards. The app's dashboard must read
the registry directly.

### Decision
The registry is a `model_versions` table in Postgres (metrics, data hash, status, promotion record) plus
artifacts and model cards in Supabase Storage. A new model is promoted only if it beats the current one on
the frozen eval set and on a recent-data slice.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Supabase table + Storage (proposed) | No new infrastructure; the app and monitoring query it with SQL; RLS for free | — |
| MLflow | Standard tracking UI and model registry | Needs a tracking server and backing store to host, which is new infrastructure; the dashboard would integrate with a second system |
| Weights & Biases | Excellent experiment tracking UX | External paid service for teams; data leaves our stack; needs approval |

### Why this option wins
The registry's main consumers are our own promotion job and the in-app model-health page. Both are simpler
against the database they already use. The volume of experiments for one developer doesn't need a
dedicated tracking product.

### Trade-offs we accept
- No off-the-shelf experiment comparison UI.
- We maintain the schema and the promotion logic ourselves.

### Revisit when
Running more than ~20 experiments a week, or needing side-by-side run comparison beyond what the
model-health page offers. Then run MLflow on Railway with the same Postgres as its backend.

---

## ADR-018: Static grain tile instead of an SVG noise filter
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site

### Context
The design calls for subtle film grain over the photos. The first build used an inline SVG `feTurbulence`
filter as a CSS background. Lighthouse mobile then scored Performance 64: total blocking time was about
1.9 s, inside a single 3.2 s main-thread task with no script attributed to it.

### Decision
Replace the filter with a 128 px PNG noise tile, generated by `scripts/images.mjs` with a fixed seed.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Pre-rendered PNG tile (chosen) | Decoded once, painted like any image | — |
| SVG `feTurbulence` background | No asset; tweakable in CSS | Rasterized on the main thread for every grain layer; the measured cause of the TBT spike |
| No grain | Zero cost | Loses the photographic texture that ties the monochrome look together |

### Why this option wins
It is evidence-based. After the swap, mobile TBT fell from about 1.9 s to 50–70 ms and Performance rose
from 64 to 94, with no visible difference at the chosen opacity.

### Trade-offs we accept
A 26 KB asset, and the grain doesn't scale with device pixel ratio.

### Revisit when
A design change needs animated grain. That would need a canvas or WebGL approach, measured the same way.

---

## ADR-019: One accent colour, with a separate text shade for light backgrounds
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site

### Context
The brief allowed safety orange or blueprint blue as the single accent. The page alternates near-black and
off-white sections, and must meet WCAG AA contrast.

### Decision
Use safety orange `#FF6A13`, which has a 6.9:1 contrast ratio on `#0B0B0C`. On off-white it is decorative
only. Text there uses `#B84600`, at 4.7:1 on `#F2F0EB`.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Safety orange + darker text shade (chosen) | Reads as "construction" instantly; passes AA everywhere it carries text | — |
| Blueprint blue `#2F6BFF` | Ties to drawings and the blueprint grid | Overlaps with the default "SaaS blue"; 4.4:1 on near-black, just under AA for small text |
| Orange everywhere, one shade | Simplest | `#FF6A13` on off-white is 2.5:1, which fails AA for body text |

### Why this option wins
It is the most distinctive choice for the domain, and the two-shade rule keeps accessibility at 100 in
Lighthouse.

### Trade-offs we accept
Two tokens to keep in sync (`--color-accent`, `--color-accent-ink`).

### Revisit when
A brand identity is defined, or user testing shows orange reads as a warning state in the app's risk views.
That is a real risk in Phase 2, where orange may need to be reserved for "at risk".

---

## ADR-020: Real and synthetic data are separate classes, reported separately
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Data

### Context
The models need RFIs with trades, open and close dates, and schedule links. Public bid packages routinely
publish spec books, drawing sets and addenda answering bidder questions. Construction-phase RFI logs with
dates are rarely public. Records requests to three agencies (Decision D2 in
[docs/PHASE2_PLAN.md](docs/PHASE2_PLAN.md)) may add one or two projects, but they take weeks and may never
arrive. Without enough data, the survival, Monte Carlo and matcher pipelines can't be built or tested at
realistic scale. Without a hard line between data classes, any result could quietly be a synthetic one.

### Decision
Data comes in two classes:
- **Real:** public documents and logs, each recorded in `DATA_SOURCES.md`.
- **Synthetic:** generated from a real project's spec sections and sheets by a seeded, versioned generator.

Every row carries `is_synthetic`, and synthetic rows also carry the generator version. Every metric is
computed and reported separately for real and for synthetic data. Only real-data metrics are published
as results; a synthetic metric is always labelled "pipeline check, synthetic data". If the real data for
a metric is thin, the metric is published with a "limited" label and its sample size.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Two labelled classes, reported separately (chosen) | Every pipeline can be built now; every published number is traceable to real data | — |
| Real data only | Nothing synthetic to explain | Survival, Monte Carlo and the matcher would have little or nothing to train or test on until records requests arrive, so most of Phase 2 would block on outside agencies |
| Mix real and synthetic, report blended metrics | Largest training set; one number per metric | A blended number can't be interpreted, and the generator's assumptions would leak into "results". That is invented data by another name |
| Wait for records requests before building | Cleanest data story | Timelines are outside our control; the plan must not block on them (D2) |

### Why this option wins
It lets the engineering proceed at full scale while keeping the evaluation honest. Training on synthetic
data is allowed (for example, to pre-train the matcher), but the test sets that produce published numbers
are real-only. The split also gives interviewers a direct answer to "how do you know these numbers are
real?"

### Trade-offs we accept
- Two of everything in the reports.
- Synthetic distributions reflect the generator's assumptions, which will be documented in ADR-025, not
  observed construction behaviour.
- Real-data survival evaluation may stay small and labelled "limited".

### Revisit when
Real dated RFI logs cover at least three projects and 500 closed RFIs. Then synthetic data drops to a
pipeline-test fixture and stops being used for training.

---

## ADR-021: M0 foundations: uv workspace, plain SQL migrations, CI against a real Postgres
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Infra

### Context
Phase 2 spans a shared Python package (`ml/`), a FastAPI worker (`workers/`), database migrations
(`supabase/`) and, from M6, a Next.js app. Before any data or model code exists, we need:
- one way to install and lint everything
- migrations that are proven to apply to an empty database
- logs that the model-health page and an interviewer can both read

### Decision
- **Python:** a `uv` workspace at the repo root with two members: `plumbline` (`ml/`), the shared
  package, and `plumbline-workers` (`workers/`). Python 3.12, `ruff` for lint and format, `pyright`
  for types, `pytest` for tests. `uv.lock` is committed and CI installs with `--locked`.
- **Migrations:** plain SQL files in `supabase/migrations/`, named the way the Supabase CLI expects. CI
  applies them to a fresh `pgvector/pgvector:pg17` database and runs the DB tests on every relevant PR.
- **Logging:** stdlib `logging` with a small JSON formatter: one object per line, with event name and fields.
- **Security default:** row-level security is enabled on every table from the first migration, with no
  policies yet, so browser clients see nothing until M6 adds per-project policies. A test fails if any
  table lacks RLS.
- **Scope:** the Next.js app and its `pnpm` workspace are deferred to M6, when there is a UI to build.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| uv workspace + plain SQL migrations (chosen) | One lockfile, fast installs; SQL is what Supabase runs, so nothing is translated | — |
| Poetry or pip-tools per package | Familiar | Slower, and no first-class workspace; two lockfiles to keep in sync |
| An ORM migration tool (Alembic, Prisma) | Auto-generated diffs | A second schema language next to Supabase's SQL; RLS policies, SQL functions and pgvector indexes end up hand-written anyway |
| Testing migrations only with `supabase start` | Closest to production | Needs Docker on every machine and in CI; a plain Postgres with pgvector covers what M0–M5 use |
| structlog | Richer logging API | An extra dependency for what a 30-line formatter does |

### Why this option wins
Migrations are the riskiest shared artifact, and they're tested against a real Postgres on every PR. The
security default (RLS on, no policies) is enforced by a test rather than by memory.

### Trade-offs we accept
- Local DB tests need a disposable Postgres. The test fixture refuses any database whose name lacks
  "test", because it drops the schema.
- Testing on plain Postgres skips Supabase's `auth` schema, so RLS policy tests arrive with M6.
- pgvector isn't available for the local Homebrew Postgres 16, so vector migrations are first checked in CI.

### Revisit when
M6 adds auth and RLS policies; their tests need Supabase's `auth.uid()`. At that point, move the DB tests
to `supabase start` (Docker) in CI.

---

## ADR-022: Reserve-then-settle budget guard for every Claude call
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Infra

### Context
Decision D1 caps Claude API spend at **$20 a month**, across development and the public demo together.
Calls must stop with a warning at 80%, every call's cost must be logged to Supabase, and visitors must not
be able to burn the budget. A cap enforced by reading a bill after the fact is not a cap, and parallel
eval jobs could each see "under budget" and overshoot together.

### Decision
All Claude calls go through `GuardedClaude` (`ml/plumbline/llm/`):
1. **Count:** count the request's input tokens with `messages.count_tokens`.
2. **Reserve:** reserve the call's **worst-case** cost: every input token at the 1-hour cache-write rate,
   plus the full `max_tokens` of output. The reservation happens inside a transaction holding a Postgres
   advisory lock, and it checks month-to-date spend, where open reservations count at their worst case.
3. **Thresholds:**
   - Past **80% ($16)**, every call is refused with `BudgetPaused`, until
     `PLUMBLINE_LLM_BUDGET_ACK_80=<YYYY-MM>` acknowledges that month.
   - Past **$20**, `BudgetExhausted`, with no override.
4. **Settle:** record the real cost from `usage`, including cache writes and reads, in `llm_calls`.
5. **On failure:**
   - An error response from the API releases the reservation.
   - A timeout or dropped connection keeps it as spent (`unknown`), because the call may have been billed.

Prices live in one table, `pricing.py`, dated 2026-11-03. An unknown model ID is refused rather than
guessed. Model tiers:
- `claude-haiku-5-5` for bulk work
- `claude-opus-5-5` for drafting

Both are set by environment variables.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Reserve worst case, then settle (chosen) | Parallel calls can't overshoot; every call is logged either way | — |
| Log after the call, check before (no reservation) | Simpler | N concurrent calls each pass the check, then all bill; the cap leaks under exactly the eval workloads we run |
| Only the Anthropic Console spend limit | No code | Can't warn at 80% or acknowledge per month; doesn't log per-purpose cost into our database for the model-health page |
| Estimate tokens locally (a heuristic) | No extra API round-trip | Token counts are model-specific; an undercount weakens the bound. `count_tokens` is exact |

### Why this option wins
The guarantee is structural. No code path sends a request without a reservation that already fits under
the threshold, and the advisory lock serializes reservations across processes. The worst-case bound is
deliberately pessimistic, so the guard errs toward stopping early.

### Trade-offs we accept
- An extra `count_tokens` round-trip per call.
- Pessimistic reservations temporarily block budget during large parallel batches.
- Crashed processes leave `reserved` rows counting against the month. That is conservative, but they
  need a cleanup job (added with the job runner).
- The demo's protection is layered: precomputed outputs first, rate limits second, this guard last. The
  first two arrive in M6.

### Revisit when
- Pricing changes: update `pricing.py` with the new date.
- The monthly cap changes.
- Batch API use for evals. It bills at 50%, so it needs its own pricing path.

---

## ADR-023: Railway runs only the API worker and the weekly job
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Infra

### Context
[ADR-013](#adr-013-fastapi-workers-on-railway-for-heavy-compute) proposed Railway for heavy compute. Decision
D3 fixes the budget instead: the existing **$5 Railway plan**, with a warning before anything could push
the bill past about $10/month. OCR of spec books, model training, Monte Carlo batches and eval runs are
CPU-heavy but **not latency-sensitive**: they run when data or code changes, not when a user clicks.

### Decision
- **Railway:** only the FastAPI API/inference worker, with sleep or scale-to-zero when idle where the
  platform offers it, plus the weekly scheduled retrain-and-monitor job.
- **Locally or in GitHub Actions:** training, OCR batches, Monte Carlo batch precomputation and evals.
  Their outputs (model artifacts, cached risk runs) are written to Supabase.
- **Cost check:** before any change adds a Railway service, increases instance size or keeps a service
  always on, I estimate the monthly cost and ask first if it could pass ~$10.

ADR-013 stays Proposed for the API worker's shape; this ADR narrows where heavy compute runs.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Railway for API + weekly job; batch elsewhere (chosen) | Fits the $5 plan; batch jobs get free CI minutes or a laptop | — |
| Everything on Railway (ADR-013 as proposed) | One platform, one deploy | Training and OCR on always-available instances is the fastest way past $10/month |
| Batch on a GPU or serverless platform (e.g., Modal) | Fast OCR and embedding | A new paid service; needs approval, and CPU throughput isn't measured yet |
| No Railway: the API on Vercel functions too | No second platform | The Python ML stack and model loading don't fit serverless limits (ADR-013) |

### Why this option wins
It puts each job where its cost is lowest given its latency needs. Only user-facing inference needs to be
always reachable, and even that can sleep for a portfolio demo.

### Trade-offs we accept
- A sleeping worker adds cold-start latency to the first demo request.
- Batch results depend on CI or the laptop being run, so precomputed outputs can go stale between runs.
- GitHub Actions minutes are finite; long OCR runs may need to be local.

### Revisit when
The API worker's measured cost passes $8/month, or the demo's cold start exceeds 10 s. Then propose a
change with its cost.

---

## ADR-026: Postgres `jobs` table with SKIP LOCKED as the work queue
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Infra

### Context
The web app on Vercel must hand slow work (OCR, embedding, agent drafts) to Python workers. Volume is small
(tens to hundreds of jobs a day), the budget is tight (ADR-023), and Supabase Postgres is already the
system of record.

### Decision
A `jobs` table, with two SQL functions:
- `claim_job(worker, kinds)` takes the oldest runnable job using `FOR UPDATE SKIP LOCKED`, so workers
  never collide.
- `finish_job(id, error)` marks success, or on error re-queues with exponential backoff (2^attempts
  minutes) until `max_attempts`, then marks the job failed.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Postgres table + SKIP LOCKED (chosen) | No new service; jobs, results and costs live in one database; transactional enqueue | — |
| Redis-backed queue (RQ, Celery) | Mature tooling, fast | A new service to pay for and run; job state split from the data it describes |
| Supabase Queues (pgmq) | Managed, also in Postgres | Another extension and API to learn for the same guarantees at our volume; revisit if we need visibility timeouts at scale |
| Calling Railway directly over HTTP | Simplest | Work is lost if the worker is asleep or restarts; no retries |

### Why this option wins
At this volume, the queue's job is correctness: no double-processing, retries, and a visible history. The
DB tests prove it, including two workers racing for one job. Everything stays inside the existing database.

### Trade-offs we accept
- Workers poll, so pickup has some latency.
- A crashed worker leaves a job `running` until a reaper resets stale locks, which comes with the job
  runner in M1.

### Revisit when
Sustained throughput exceeds ~10 jobs/second, or polling cost shows up on the database's CPU.

---

## ADR-029: pypdfium2 for PDF text and rendering, not PyMuPDF
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Data (M1)

### Context
Ingestion needs three things from a PDF library:
- the text layer of each page
- character positions, to find sheet numbers in title blocks
- page rendering, for OCR

The plan (M1) named PyMuPDF. When we checked licences before adding the dependency, we found PyMuPDF is
AGPL-3.0 or commercial. The workers that run ingestion are a network service (ADR-013), and an FDE-style
deployment for a customer would usually need a permissive licence.

### Decision
Use **pypdfium2** (Apache-2.0 / BSD-3-Clause bindings to Google's PDFium, also permissive) for:
- text extraction (`get_text_range`)
- character boxes (`get_charbox`)
- rendering to images for OCR

The plan's wording is superseded on this point.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| pypdfium2 (chosen) | Permissive licence; PDFium is Chrome's PDF engine; fast; renders and extracts text with character boxes | Lower-level API; fewer layout helpers (no ready-made text blocks with font sizes) |
| PyMuPDF | Rich layout API (blocks, spans, font sizes); the plan's first choice | AGPL-3.0 or a commercial licence. Network use triggers source-sharing obligations, which would constrain customer deployments |
| pdfplumber / pdfminer.six | MIT; detailed character and line objects | Slow on 1,000-page books; no rendering, so OCR would need a second library anyway |

### Why this option wins
It covers all three needs in one permissive dependency. It parsed all 2,764 pages of our four projects,
and the speed was adequate (segmenting a 1,068-page spec book takes seconds). The one layout signal we
needed, glyph height for picking sheet numbers, comes from character boxes.

### Trade-offs we accept
- No font-size or span API: glyph height from `get_charbox` stands in for font size.
- pyright needs one suppression, because pypdfium2 annotates the render scale as `int`.

### Revisit when
We need table structure from PDFs (bid tabulations, schedules), which pdfplumber handles better. Or the
licensing position of PyMuPDF changes.

---

## ADR-025: Synthetic RFI logs on real project structure, with stated assumptions
**Date:** 2026-12-11   **Status:** Accepted
**Phase / Area:** Data (M1)

### Context
The survival, routing and change-order models need construction-phase RFI logs with dates, trades and
outcomes. Our real sources are bid documents, which have none; dated logs depend on the records requests,
which may not arrive (ADR-020). The pipelines still have to be built and tested at a realistic scale.

### Decision
A seeded, versioned generator (`ml/plumbline/data/synthetic.py`, version `synth-rfi-v1`). For each real
project it takes the **real structure**: spec section numbers, divisions, printed titles, section lengths
and resolved sheet numbers. On that structure it generates an RFI log from **stated assumptions**
(`ParamsV1`):

| Assumption | v1 value | Why this shape |
|---|---|---|
| RFIs per technical section | Poisson, mean 0.9 per section in divisions 02-49 | More scope, more questions |
| Which section draws an RFI | Weighted by section length in pages | Longer sections carry more requirements |
| Construction duration | 6 months + 1.1 months per 100 spec pages, capped at 20 | Bigger books, longer jobs |
| When RFIs are opened | Beta(2, 3) over the duration | Questions peak early-to-mid construction |
| Days to answer | Lognormal; median by trade (5-12 days), sigma 0.75 | Right-skewed; MEP slower than finishes |
| Design change | 18% of RFIs; 2.4x longer | The main driver of slow answers |
| Engineer-reviewed | 70% of engineered trades; 1.3x longer | A second reviewer adds time |
| Project responsiveness | Lognormal project effect, sigma 0.2 | Owners and designers differ |
| Change order | 45% with a design change, 8% without | Gives the change-order model a learnable signal |
| Export date | 75% through construction | Leaves open RFIs, **right-censored** as in a live log |

**None of these numbers is calibrated to real data.** They are plausible shapes chosen so the models
have structure to find. If the records requests return dated logs, v2 will fit these parameters to them
and record the fit here.

Each project gets two outputs:
- **The truth.** Clean rows, with every hidden variable kept in `attributes`: design change, change
  order, true days to answer, seed.
- **A raw export.** The same log as a contractor's spreadsheet: five date formats including Excel
  serials, two-digit years, day-first entries, free-text trade names, missing trades, rows pasted twice,
  and year typos.

The cleaning step (`clean_rfi_log`) must recover the truth from the raw export. Comparing the two
measures cleaning on known answers. Rows load under a separate project named `SYNTHETIC twin of <code>`
(`is_synthetic = true`), never into the real project. Every row carries `generator_version`, which the
schema enforces.

Synthetic **schedules** (activities on real divisions) are out of v1. They arrive with the schedule
layer in M4 as v2.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Templated generator on real structure (chosen) | Free, deterministic, fully explainable; references real sections and sheets, so retrieval and routing see real targets | Question text is templated and repetitive. Fine for pipeline checks, not for language-model evaluation |
| LLM-written synthetic RFIs (Claude Haiku) | More natural, varied question text | Costs budget (D1) on data that is synthetic anyway; harder to reproduce exactly; adds no timing realism |
| Public RFI datasets | Would be real | We found no public construction-phase RFI dataset with dates and clear terms |
| No synthetic data; wait for records requests | Avoids any synthetic numbers | Blocks M3-M5 on agencies' timelines; the plan says nothing waits on them |

### Why this option wins
It lets every downstream pipeline run end to end now, on real document structure, at zero cost. The
known truth also turns cleaning into something we can measure.

### Trade-offs we accept
- Models trained on this data learn our assumptions back. That is why synthetic metrics are only ever
  labelled "pipeline check, synthetic data" (ADR-020).
- Templated questions make routing on synthetic text too easy: the template contains the section
  number. Real routing evaluation uses the real bid questions.

### Revisit when
- Dated real logs arrive: fit v2's parameters to them.
- The routing model needs realistic synthetic question text.
- Schedules are needed (M4).

---

## ADR-028: Labelling protocol: blind overlap first, sealed pre-labels
**Date:** 2026-12-11   **Status:** Accepted
**Phase / Area:** Data (M1)

### Context
The router (division) and retrieval (which sections answer a question) need ground-truth labels on the
real bid questions. Decision D4 says Claude pre-labels everything and the human reviews. The risk is
anchoring: a reviewer who sees a pre-label tends to accept it, so the labels would measure agreement with
Claude rather than the truth. The labelled set is small (45 real items at the end of M1), so every item
matters.

### Decision
- **Guide first.** The written guide ([ml/labeling/README.md](ml/labeling/README.md)) is committed before
  anyone labels. A rule change after labelling starts means relabelling the items it affects.
- **What gets labelled:**
  - **Division** (two digits). The trade is derived from it, never typed, so the two can't disagree.
  - **Primary and related** spec sections and sheets, for retrieval.
- **Sealed pre-labels.** Claude's pre-labels are written to a git-ignored file. Only their SHA-256 is
  committed, before the human starts. `agreement` refuses to run if the file no longer matches the seal.
- **Blind overlap first.** The human labels the overlap set from a file with no pre-label columns, and
  only then opens Claude's file.
- **Agreement:**
  - Cohen's kappa and raw agreement on division
  - top-1 agreement on the primary reference
  - mean Jaccard overlap of the first five references
  - counts of "both said none" and of items the human marked unsure
- **The human settles disagreements**, and the settled label is the ground truth. Kappa is reported from
  the blind labels, before any settling.
- **Overlap set size:** D4 asks for 50 items; we have 45, so the overlap set is **all 45**. That is
  reported as a shortfall, not padded with synthetic items.
- **Stable ids:** item ids are `<project code>/<number>` (e.g. `SW-C1831/A2-Q7`), not database UUIDs, so
  labels survive a re-ingest.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Blind overlap first, sealed pre-labels (chosen) | Kappa means something; the seal proves the pre-labels weren't adjusted after seeing the human's | Costs the human the full overlap set without help |
| Human reviews pre-labels from the start | Fastest for the human | Anchoring; agreement would be inflated and unmeasurable |
| Human labels everything, no pre-labels | No anchoring at all | Slow; D4 chose pre-labelling to save the human's time |
| Label trade and division separately | Matches how logs record trade | One determines the other in our map; two fields would only add disagreement noise |

### Why this option wins
It keeps D4's time saving for everything after the overlap set. And the one agreement number we publish
can't have been shaped by the model being judged.

### Trade-offs we accept
- 45 items give a wide confidence interval on kappa. We report the interval with the number.
- One human rater. Kappa here measures human-vs-Claude agreement, not agreement between two experts.
- Sealing proves the file didn't change. It can't prove Claude never saw a draft label, so the human's
  file must not be shared with Claude before the seal is committed.

### Revisit when
- M2 sources add items: extend the overlap set to 50, and add later items under the same guide.
- A second human rater becomes available.
- The RFI→activity link task starts (M4): its guide section is written and committed before labelling.

---

## ADR-030: Build snapshots as committed JSON, not a live database read
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site (M1)

### Context
The Build Dashboard and the launch page's status strip show progress: milestones, data quality, labels,
evaluations, ADRs and recent commits. The site is a static GitHub Pages build (ADR-001). The repo is
public. Some of the numbers live in the database, and the database also holds things that must never be
public: LLM spend, synthetic rows mixed with real ones, page text that once contained phone numbers.

### Decision
A Python exporter (`plumbline.report export`) builds versioned JSON snapshots into `site/public/data/`
**from committed files only**: the M1 data-quality report, the manifest, `docs/milestones.json`,
`evals/`, the redaction audit, DECISIONS.md and git history. Each file carries `schema_version`,
`generated_at` and the commit it was built from. The site imports them at build time.

- `export --check` rebuilds the snapshots with the recorded commit and timestamp and fails if the content
  differs, so a stale snapshot is caught instead of published.
- Public-safety rules: counts, section numbers, short titles, document names and commit subjects only.
  No document text, no spend. The output is scanned, and the export fails if a phone number or email
  appears.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Committed JSON snapshots (chosen) | Works on a static host; reviewable in a diff; CI can prove they match the repo; no keys in the browser | Numbers move only when someone runs the export and commits |
| Live read from Supabase in the browser | Always current | Needs a public key and policies for a page that only reports progress; the database isn't hosted yet; a bad policy would leak spend or synthetic rows |
| Build-time read from the database in CI | Current at each deploy | CI would need database credentials; the published numbers could no longer be traced to a commit |

### Why this option wins
Every number on the public page traces to a commit, and nothing on it needs a credential.

### Trade-offs we accept
- The dashboard is only as fresh as the last export. The `--check` step makes staleness visible rather
  than silent.
- Each snapshot commit records its parent commit, not itself (a file can't contain its own hash).

### Revisit when
The product app (ADR-033) is deployed and could serve the same figures from the database through RLS.

---

## ADR-031: The Build Dashboard lives in the launch site
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site (M1)

### Context
We needed a page showing build progress before the product exists. Two places could host it: the launch
site (Vite, GitHub Pages) or the product app planned for M6 (Next.js, ADR-013).

### Decision
The Build Dashboard is a second page of the launch site, served at `<site>/dashboard/`. It shares the
site's tokens and components and reads only the snapshots from ADR-030. The **product** app, the thing a
project manager uses, is a separate package (`web/`, ADR-033) and does not show build progress.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Second page in the launch site (chosen) | No new hosting; same look; deploys with the site | The site's bundle grows a little |
| A page inside the product app | One place for everything | The app didn't exist yet; would mix "how the build is going" with "the product" |
| A separate repo or host | Fully independent | Another deploy to maintain for one page |

### Why this option wins
It shipped with no new infrastructure, and it keeps the product app about the product.

### Trade-offs we accept
- Two front-end packages share design tokens (`design/tokens.css`) but not components: copying a small
  component is cheaper than a shared package with two React copies.

### Revisit when
The product app is public and could carry a read-only "status" page itself.

---

## ADR-032: Hand-built charts, no chart library
**Date:** 2026-12-10   **Status:** Accepted
**Phase / Area:** Site (M1)

### Context
The dashboard's charts are simple: horizontal bars, stacked bars, meters and counts, all small. The
launch page is tuned for speed (Lighthouse 100 on desktop, ADR-018). A charting library would add weight
for marks we can draw with a few `div`s.

### Decision
Charts are HTML elements styled with the site's tokens (`site/src/components/Charts.tsx`):
- thin bars with a rounded data end
- 2px gaps between touching marks
- text in text colours, never the series colour
- a legend for two or more series
- a hover/focus tooltip on every mark
- a table view for every chart

Three series colours are used on the ink surface: paper (`#e6e3dc`), accent (`#ff6a13`) and a mute gray
(`#6b6b70`). We ran them through the dataviz palette validator in dark mode against `#0b0b0c`:

| Check | Result |
|---|---|
| Colour-blind separation (worst adjacent pair) | PASS: gray vs accent, ΔE 15.6 (protan), 26.3 (tritan) |
| Normal-vision floor | PASS: ΔE 26.6 |
| Contrast against the surface | PASS: all three at or above 3:1 |
| Lightness band | FAIL: paper (0.92) and accent (0.70) sit outside the band |
| Chroma floor | FAIL: paper and gray read as neutrals |

The two failures come from choosing neutrals on purpose, so the one accent stands out (ADR-019). Because
of them, colour is never the only cue: every chart has a legend or direct labels, and a table.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Hand-built HTML marks (chosen) | No dependency; full control over tokens, motion and accessibility; tiny | We own tooltip and keyboard code |
| Recharts / Chart.js | Fast to build; axes and tooltips included | Adds tens of KB for bars; SVG/canvas output is harder to make accessible and to theme with our tokens |
| A categorical palette that passes every check | Clean validator result | Several saturated hues would fight the single-accent design |

### Why this option wins
The charts are simple enough that a library would cost more than it saves, and the result is accessible
by construction (table views, labels, keyboard focus).

### Trade-offs we accept
- Two validator checks fail by design; colour can never carry identity alone.
- Line charts or dense time series would need real work; we have none yet.

### Revisit when
A chart needs axes over time, zoom, or more than three series.

---

## ADR-033: Product app shell ahead of M2-M5
**Date:** 2026-12-12   **Status:** Accepted
**Phase / Area:** App (M6, pulled forward)

### Context
The plan builds the app in M6, after the knowledge base (M2), the core models (M3), the schedule layer
(M4) and the agent (M5). The progress dashboard (ADR-031) shows the build. It does not show the product a
project manager would use. M1 already gives real material to work with:
- 4 public State Parks bid packages: 20 documents, 2,962 pages, 291 spec sections, 276 sheets
- 45 real bidder questions with official answers
- a labelled synthetic RFI log for each project (ADR-025)

### Decision
Build the product app now in `web/` (Next.js App Router, TypeScript, Tailwind, Supabase), around the data
we have. Every feature that depends on a later milestone has its place in the layout but shows a designed
empty state naming its milestone ("Trade routing arrives in M3"). Nothing shows a placeholder prediction
or a made-up number.

**Live now (M1 data):**
- project overview with real counts
- document library with text-layer vs OCR, and data-quality issues inline
- spec and drawing viewer: the page image beside its text, with highlights
- RFI inbox and detail for the real bid questions
- full-text search (Cmd+K)
- a read-only public demo: real data only, no sign-in

**Deferred, each shown as an empty state:**

| Feature | Arrives in | What the app shows now |
|---|---|---|
| Hybrid retrieval (embeddings + BM25) | M2 | Full-text search behind the same interface |
| Chunk-level citation highlights | M2 | Section-heading, sheet-number and question highlights |
| Trade routing with conformal sets | M3 | Empty "Trade" column and panel |
| Close-time prediction (survival) | M3 | Empty "Close time" column and panel |
| Schedule view, RFI→activity links, Monte Carlo risk | M4 | Empty Gantt frame; why there's no real schedule |
| Cited draft answers with human approval | M5 | Disabled "Draft answer" panel |
| Model versions, metrics and drift monitoring | M3 / M7 | Empty states on Model health |
| Construction-phase RFIs | Records requests | Bid questions only; synthetic logs behind a filter |
| Any write action | M5 | None: the app is read-only |

Hosting: Vercel (Hobby) for the app, Supabase for Postgres, Auth and Storage. Nothing is deployed until
the owner approves; development and CI run the local Supabase stack.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| App shell now, empty states for later milestones (chosen) | Shows the real product early; forces the data model and citations to work end to end; each later milestone lands into a working UI | UI work before the models it will display; some layouts may change |
| Keep the plan: app in M6 | Builds UI once, around finished models | Nothing a PM could use for weeks; integration problems found late |
| Mock the later features with sample predictions | Looks finished | Breaks the rule against invented numbers; a reviewer can't tell real from staged |

### Why this option wins
It makes the citation path (question → section → page → highlight) real now, which every later
milestone depends on, without claiming any model result that doesn't exist.

### Trade-offs we accept
- Front-end work now that M3-M5 may reshape.
- Real "open questions" are 0: all 45 bid questions were answered in addenda. The inbox says so instead
  of padding it.
- M2 work for the viewer (chunk spans) is reserved in the schema (`page_spans.kind = 'chunk'`) but not
  built.

### Revisit when
Each milestone lands: replace its empty state with the real feature. If real construction-phase RFI logs
arrive, they join the inbox as real rows.

---

## ADR-034: App reads through RLS with the publishable key, invited members only
**Date:** 2026-12-12   **Status:** Accepted
**Phase / Area:** App (M6, pulled forward)

### Context
The app (ADR-033) has two audiences: a public demo anyone can open, and signed-in members. Members may see
things the demo must never show: synthetic rows (ADR-020) and LLM spend against the $20 cap (D1). The
service role key bypasses all policies and is for workers only. The data is read-only for now.

### Decision
- **Every read goes through Postgres row-level security as the visitor.** Server components use
  `@supabase/ssr` with the publishable (anon) key and the visitor's session. The app never holds the
  service role key.
- **Policies** (migration `20261212000000_app_shell.sql`):
  - anonymous visitors and signed-in non-members see real rows only
  - members also see synthetic rows, `llm_calls` and spend
  - membership is an email in `private.members`, checked by a `security definer` function
  - child tables (pages, sections, sheets, spans, references) follow their parent's visibility
  - views run with `security_invoker`, so they can't widen access
- **Read-only privileges.** `insert`, `update`, `delete`, `truncate`, `references` and `trigger` are
  revoked from `anon` and `authenticated` (also as default privileges), and so is `execute` on the job
  queue functions.
- **Auth:** magic links only, sign-ups disabled, `shouldCreateUser: false`. Members are invited by hand.
  The sign-in form gives the same answer whether or not an email is a member.
- **Development and CI** run the Supabase CLI's local stack (Postgres, Auth, Storage, Mailpit). Plain
  Postgres tests get the Supabase roles and `auth.jwt()` from `scripts/supabase_shim.sql`.
- `ml/tests/test_rls.py` checks who sees what as anon, a stranger and a member, that the app roles can't
  write, and that search respects the same policies.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| supabase-js + RLS with the publishable key (chosen) | One enforcement point in the database; the demo can't leak synthetic rows even through a bug in the app; no secret on the web tier | Policies are SQL that must be tested; some queries go through views or RPCs |
| Direct Postgres (ORM) with a privileged role, checks in app code | Full SQL freedom; typed ORM | Every query must remember the filters; one missed `where` leaks data; a database secret on Vercel |
| A FastAPI layer on Railway between app and database | Central API for later write actions | Another service and hop for read-only pages; Railway budget is for workers (ADR-023) |
| Open sign-ups with roles | Easier to try | Anyone could sign up; spend and synthetic data are not for the public |

### Why this option wins
The rule "the demo shows real data only, and no spend" is enforced by the database for every query,
including ones not written yet, and the web tier holds no secret.

### Trade-offs we accept
- Policies with `exists` subqueries cost some query time; indexes were added on the join columns.
- Generated types must be regenerated (`npm run db:types`) after each migration; CI checks they match.
- A members list in SQL is managed by hand. That is fine for one owner and a few reviewers.

### Revisit when
- Write actions arrive (M5 draft approval): add narrow write policies or a server-side worker path.
- More than a handful of members, or per-project access, is needed.

---

## ADR-035: Redacted page images, published fail-closed
**Date:** 2026-12-12   **Status:** Accepted
**Phase / Area:** Data (M1, for the app)

### Context
The viewer shows the PDF page beside the extracted text, and citations highlight a span on both. The
text in the database is already scrubbed of phone numbers and emails (620 replacements across the
corpus). The page images would show the originals, since the PDFs are public bid documents that list
contacts. Raw PDFs stay out of the repo and out of the app.

### Decision
`ml/plumbline/data/page_images.py` renders every page with pypdfium2 (ADR-029) to WebP, quality 60:
- 1600px on the long edge, 3600px for drawings
- grayscale unless the page has real colour (mean saturation above 12)

It finds each phone number and email with the same patterns as the text scrub. Its boxes come from:
- the PDF's character boxes on text-layer pages
- Tesseract word boxes on OCR pages

Each box is painted over before saving.

- **Fail-closed:** a page's image is published only if the number of boxes painted is at least the
  number of scrubs recorded for that page (`pages.pii_redactions`). Otherwise the image is withheld and
  the viewer says so.
- **Highlights:** the same pass records `page_spans`: a character range plus boxes as fractions of the
  page, already rotated to how the page is displayed. Kinds now:
  - `section_heading`
  - `sheet_number` (the title-block occurrence)
  - `rfi_question`

  `chunk` is reserved for M2.
- Images go to a public Storage bucket (`page-images`), uploaded with the service key by the worker
  script, never by the app.

First run: 2,962 pages rendered, 0 withheld, 620 boxes painted (equal to the 620 text scrubs). Spans:
- section headings: 291 of 291
- bid questions: 45 of 45
- sheet numbers: 215 of 276. On the Anderson drawings, 3 of 51 sheet numbers are found, because they
  don't appear verbatim in the text layer.

The images total 362 MB.

### Alternatives considered
| Option | Why it was attractive | Why we did NOT choose it |
|---|---|---|
| Pre-rendered redacted WebP (chosen) | Redaction is checked before anything is public; fast to load; no PDF in the browser | 362 MB of storage; re-render when redaction changes |
| PDF.js on the original PDFs | Crisp vector pages; selectable text | Serves unredacted PDFs; heavy client; would need the raw files hosted |
| Render on request in a worker | No stored images | A server on every page view; slow first paint; Railway budget |
| Text only, no images | Nothing to redact | Drawings are meaningless as text; citations can't point at the page |

### Why this option wins
It's the only option where an image becomes public only after a count proves its redactions match the
text scrub, and the page still looks like the document a PM knows.

### Trade-offs we accept
- 362 MB counts against Supabase's free 1 GB storage.
- WebP at quality 60 softens fine drawing text; the long edge for drawings is larger to compensate.
- The count check proves no scrub was missed by position; it can't find contact details the text scrub
  itself never matched.
- Sheet-number highlights are missing where the title block isn't in the text layer.

### Revisit when
- M2 chunks need highlight boxes.
- Storage passes about 70% of the free tier.
- OCR improves the drawings' sheet-number recall.
