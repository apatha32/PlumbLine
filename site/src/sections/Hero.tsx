import { hero, site } from '../content'
import { ArrowIcon, GitHubIcon, MagneticLink } from '../components/Buttons'
import { DimensionLine } from '../components/Drafting'
import { Headline } from '../components/Headline'
import { Picture } from '../components/Picture'
import { useGsap } from '../lib/hooks'
import { gsap } from '../lib/motion'

const GRID_X = Array.from({ length: 11 }, (_, i) => 120 + i * 120)
const GRID_Y = Array.from({ length: 7 }, (_, i) => 120 + i * 120)

export function Hero() {
  const ref = useGsap<HTMLElement>((el, reduced) => {
    const q = gsap.utils.selector(el)
    const lines = q('[data-grid-line]')
    const cards = q('[data-doc-card]')

    if (reduced) {
      gsap.from([q('[data-hero-fade]'), q('.line-mask > span'), q('[data-panel]'), cards], {
        opacity: 0,
        duration: 0.8,
        stagger: 0.05,
      })
      return
    }

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
    tl.fromTo(lines, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: 0.04 })
      .from(q('.line-mask > span'), { yPercent: 115, duration: 1.2, ease: 'power4.out', stagger: 0.1 }, 0.3)
      .from(q('[data-hero-fade]'), { opacity: 0, y: 18, duration: 0.9, stagger: 0.08 }, 0.7)
      .from(q('[data-panel]'), { opacity: 0, scale: 0.96, duration: 1 }, 0.9)
      .from(
        cards,
        {
          opacity: 0,
          x: (i) => [-90, 110, -60][i] ?? 0,
          y: (i) => [-70, 30, 90][i] ?? 0,
          rotation: (i) => [-8, 6, -4][i] ?? 0,
          duration: 1.3,
          ease: 'expo.out',
          stagger: 0.14,
        },
        1.1,
      )
      .add(() => {
        // idle float once settled: transform only, tiny amplitude
        cards.forEach((c, i) =>
          gsap.to(c, { y: i % 2 ? 5 : -5, duration: 3 + i * 0.6, ease: 'sine.inOut', repeat: -1, yoyo: true }),
        )
      })

    // Parallax on scroll for the photo; content drifts up slightly.
    gsap.to(q('[data-parallax]'), {
      yPercent: 14,
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true },
    })
  })

  return (
    <section
      ref={ref}
      id="top"
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      {/* Photo: grayscale, duotone wash, grain, gradients for legibility */}
      <div className="grain absolute inset-0 -z-10">
        <div data-parallax className="absolute -inset-x-0 -top-[6%] -bottom-[14%]">
          <div className="kenburns size-full">
            <Picture image="hero" sizes="100vw" priority className="size-full object-cover object-[50%_70%]" />
          </div>
        </div>
        <div className="duotone" />
        <div className="absolute inset-0 z-[1] bg-gradient-to-t from-ink via-ink/70 to-ink/30" />
        <div className="absolute inset-0 z-[1] bg-gradient-to-r from-ink/90 via-ink/40 to-transparent" />
      </div>

      {/* Blueprint grid that draws itself in */}
      <svg
        aria-hidden
        className="absolute inset-0 -z-[5] size-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <g stroke="rgb(255 255 255 / 0.10)" strokeWidth="1" vectorEffect="non-scaling-stroke">
          {GRID_X.map((x) => (
            <path key={`x${x}`} data-grid-line d={`M${x} 0V900`} pathLength={1} strokeDasharray="1" />
          ))}
          {GRID_Y.map((y) => (
            <path key={`y${y}`} data-grid-line d={`M0 ${y}H1440`} pathLength={1} strokeDasharray="1" />
          ))}
        </g>
        <g stroke="rgb(255 106 19 / 0.55)" strokeWidth="1">
          <path data-grid-line d="M840 120V780" pathLength={1} strokeDasharray="1" />
          <path data-grid-line d="M832 128l16-16M832 788l16-16" pathLength={1} strokeDasharray="1" />
        </g>
        <g fill="rgb(255 255 255 / 0.35)" fontFamily="JetBrains Mono Variable, monospace" fontSize="10">
          <text x="126" y="112">A</text>
          <text x="246" y="112">B</text>
          <text x="366" y="112">C</text>
          <text x="486" y="112">D</text>
          <text x="1300" y="868">A-000 · COVER</text>
        </g>
      </svg>

      <div className="mx-auto grid w-full max-w-7xl flex-1 items-end gap-12 px-5 pt-28 pb-12 md:px-8 lg:grid-cols-12 lg:pt-32 lg:pb-16">
        <div className="lg:col-span-7">
          <p data-hero-fade className="label inline-flex items-center gap-2.5 text-mute">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-accent" />
            </span>
            {hero.eyebrow}
          </p>
          <Headline
            as="h1"
            id="hero-title"
            reveal={false}
            lines={hero.headlineLines}
            className="mt-6 text-[clamp(2.6rem,5.2vw,5.25rem)] leading-[0.94] font-semibold tracking-[-0.04em] text-balance"
          />
          <DimensionLine label="Spec · Drawings · RFIs · Schedule" className="mt-7 max-w-xl text-mute" />
          <p data-hero-fade className="mt-5 max-w-xl text-lg leading-relaxed text-paper/85">
            {hero.subhead}
          </p>
          <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-3">
            <MagneticLink href={site.repoUrl} external icon={<GitHubIcon />}>
              {hero.ctas.github}
            </MagneticLink>
            <DemoButton />
            <MagneticLink href="#build-log" variant="ghost" icon={<ArrowIcon className="size-4 rotate-90" />}>
              {hero.ctas.follow}
            </MagneticLink>
          </div>
        </div>

        <HeroPanel />
      </div>
    </section>
  )
}

function DemoButton() {
  if (site.demoUrl) {
    return (
      <MagneticLink href={site.demoUrl} external variant="ghost">
        {hero.ctas.demo}
      </MagneticLink>
    )
  }
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-disabled="true"
        aria-describedby="demo-tip"
        onClick={(e) => e.preventDefault()}
        className="inline-flex h-12 cursor-not-allowed items-center gap-2 rounded-full border border-dashed border-white/25 px-6 text-[0.95rem] whitespace-nowrap text-paper/70"
      >
        {hero.ctas.demo} <span className="text-paper/60">— Coming Soon</span>
      </button>
      <span className="label pointer-events-none absolute -top-2.5 right-4 rounded-full border border-accent/40 bg-ink px-2 py-0.5 text-[0.6rem] text-accent">
        {hero.ctas.demoPill}
      </span>
      <span
        id="demo-tip"
        role="tooltip"
        className="glass pointer-events-none absolute bottom-full left-1/2 z-10 mb-3 w-64 -translate-x-1/2 rounded-2xl px-4 py-3 text-sm leading-snug text-paper opacity-0 transition-opacity duration-300 group-focus-within:opacity-100 group-hover:opacity-100"
      >
        {hero.ctas.demoTooltip}
      </span>
    </span>
  )
}

function HeroPanel() {
  const { preview } = hero
  return (
    <div className="relative lg:col-span-5">
      <div data-panel className="glass relative rounded-[2rem] p-5 md:p-6">
        <p className="label mb-5 text-[0.65rem] text-mute">{preview.label}</p>

        <div className="flex flex-col gap-3">
          {/* Spec page */}
          <article data-doc-card className="rounded-2xl bg-paper p-4 text-ink shadow-2xl shadow-black/40 md:ml-10">
            <div className="label flex justify-between text-[0.65rem] text-mute-dark">
              <span>{preview.spec.sheet}</span>
              <span>{preview.spec.title}</span>
            </div>
            <p className="mt-2 font-semibold tracking-tight">{preview.spec.subtitle}</p>
            <ul className="mt-3 space-y-1.5 font-mono text-[0.7rem] text-mute-dark">
              {preview.spec.lines.map((l, i) => (
                <li key={l} className="flex items-center gap-2">
                  <span className={i === 1 ? 'text-accent-ink' : ''}>{l}</span>
                  <span aria-hidden className={`h-1 flex-1 rounded-full ${i === 1 ? 'bg-accent/50' : 'bg-ink/10'}`} />
                </li>
              ))}
            </ul>
          </article>

          {/* RFI */}
          <article data-doc-card className="rounded-2xl border border-white/10 bg-ink-2/90 p-4 md:mr-8">
            <div className="label flex justify-between text-[0.65rem] text-mute">
              <span>{preview.rfi.sheet}</span>
              <span>{preview.rfi.id}</span>
            </div>
            <p className="mt-2 font-medium tracking-tight">{preview.rfi.title}</p>
            <p className="mt-3 inline-flex rounded-full bg-accent/15 px-2.5 py-1 font-mono text-[0.68rem] text-accent">
              {preview.rfi.routed}
            </p>
            <p className="mt-2 font-mono text-[0.68rem] text-mute">{preview.rfi.cites}</p>
          </article>

          {/* Schedule */}
          <article data-doc-card className="rounded-2xl border border-white/10 bg-ink-2/90 p-4 md:ml-16">
            <div className="label flex justify-between text-[0.65rem] text-mute">
              <span>{preview.schedule.sheet}</span>
              <span>{preview.schedule.title}</span>
            </div>
            <div aria-hidden className="mt-3 space-y-1.5">
              {[
                [0, 38],
                [22, 30],
                [48, 34, true],
                [70, 26],
              ].map(([start, len, hot], i) => (
                <div key={i} className="h-2 rounded-full bg-white/5">
                  <div
                    className={`h-2 rounded-full ${hot ? 'bg-accent' : 'bg-white/25'}`}
                    style={{ marginLeft: `${start}%`, width: `${len}%` }}
                  />
                </div>
              ))}
            </div>
            <p className="mt-3 font-mono text-[0.68rem] text-accent">{preview.schedule.note}</p>
          </article>
        </div>
      </div>
    </div>
  )
}
