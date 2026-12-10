# Decisions

A running log of technical choices and why they were made. Newest at the bottom.

## 2026-12-10 · Phase 1: launch page

**GSAP + ScrollTrigger over Framer Motion.** The pipeline section needs scroll-scrubbed progress with
pinning, and the hero needs a sequenced timeline (grid draws, then headline, then cards). ScrollTrigger
does both directly; Framer Motion would need hand-rolled pinning. Lenis drives smooth scrolling from
GSAP's ticker so both share one clock.

**Transform and opacity only.** Image "wipes" are a cover panel scaling away, not an animated
`clip-path`; the architecture data flow is a translated strip, not an animated `stroke-dashoffset`.
The one exception is the one-off `stroke-dashoffset` line drawing in the hero and the architecture wires.

**Static grain tile instead of an SVG `feTurbulence` filter.** The first build used inline SVG noise for
film grain. Lighthouse mobile showed ~1.9 s of total blocking time from rasterising it on every photo layer.
A 128 px PNG tile brought TBT to ~50 ms and mobile performance from 64 to 94.

**Images are processed once and committed.** `scripts/images.mjs` downloads the Unsplash originals and
writes grayscale AVIF/WebP at three widths. CI never touches the network for images, builds are
reproducible, and the hero AVIF is ~38 KB at 1920 px (budget: 250 KB).

**One photo dropped for branding.** A candidate "workers reviewing a tablet" photo showed a real
company's logo on hard hats and vests. A launch page shouldn't imply an affiliation, so it was not used.

**Self-hosted fonts via Fontsource.** Inter Tight and JetBrains Mono ship from the same origin, which avoids
a render-blocking request to Google Fonts and keeps the page working without third-party calls.

**Accent: safety orange `#FF6A13`.** It reads as "construction" immediately and has 6.9:1 contrast on the
near-black background. On the off-white sections it is decorative only; text there uses a darker
`#B84600` to meet AA.

**Evaluation section shows no numbers.** Metric cards show an em dash and "Pending" until a real eval
run exists. The hero's product preview is labeled "Illustrative preview · not real project data".

**Base path from the repo name.** CI sets `BASE_PATH=/<repo>/` so renaming the repository doesn't break
asset URLs.
