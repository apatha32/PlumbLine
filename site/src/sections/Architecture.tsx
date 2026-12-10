import { Fragment } from 'react'
import { architecture } from '../content'
import { CornerTicks } from '../components/Drafting'
import { GlassCard } from '../components/GlassCard'
import { SectionHeader } from '../components/SectionHeader'
import { useGsap } from '../lib/hooks'
import { gsap } from '../lib/motion'

/**
 * Vercel ↔ Supabase ↔ Railway. Connectors are SVG lines that draw in on scroll;
 * after that, a dashed "flow" keeps moving (transform only) to show data in motion.
 */
export function Architecture() {
  const ref = useGsap<HTMLElement>((el, reduced) => {
    const q = gsap.utils.selector(el)
    if (reduced) return
    gsap
      .timeline({ scrollTrigger: { trigger: q('[data-diagram]')[0], start: 'top 70%', once: true } })
      .fromTo(q('[data-wire]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', stagger: 0.3 })
      .from(q('[data-wire-label]'), { opacity: 0, duration: 0.6, stagger: 0.3 }, 0.4)
      .from(q('[data-flow]'), { opacity: 0, duration: 0.6 }, '>-0.2')
  })

  const { nodes, links } = architecture

  return (
    <section ref={ref} id="architecture" aria-labelledby="architecture-title" className="relative overflow-hidden bg-ink">
      <div className="blueprint-grid absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
        <SectionHeader
          index="04"
          label={architecture.label}
          sheet={architecture.sheet}
          lines={architecture.headlineLines}
          intro={architecture.intro}
          headingId="architecture-title"
        />

        <figure data-diagram className="relative p-4 text-white/25 md:p-10">
          <CornerTicks />
          <figcaption className="sr-only">{architecture.caption}</figcaption>
          <div className="flex flex-col items-stretch lg:flex-row">
            {nodes.map((node, i) => (
              <Fragment key={node.id}>
                <div className="lg:flex-1">
                  <GlassCard className="p-6 text-paper md:p-7">
                    <div className="label flex justify-between text-[0.65rem] text-mute">
                      <span>{node.role}</span>
                      <span className="text-accent">{String(i + 1).padStart(2, '0')}</span>
                    </div>
                    <h3 className="mt-5 text-3xl font-semibold tracking-tight">{node.name}</h3>
                    <ul className="mt-5 space-y-2 border-t border-white/10 pt-5">
                      {node.items.map((item) => (
                        <li key={item} className="flex items-center gap-3 font-mono text-sm text-paper/85">
                          <span aria-hidden className="size-1.5 rounded-[1px] bg-accent" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </GlassCard>
                </div>
                {links[i] && <Connector label={links[i].label} />}
              </Fragment>
            ))}
          </div>
        </figure>
      </div>
    </section>
  )
}

function Connector({ label }: { label: string }) {
  return (
    <div aria-hidden className="relative flex h-28 items-center justify-center lg:h-auto lg:w-32 lg:shrink-0 xl:w-44">
      {/* vertical (stacked) */}
      <svg className="h-full w-6 lg:hidden" viewBox="0 0 24 96" preserveAspectRatio="none" fill="none">
        <path data-wire d="M12 0V96" stroke="rgb(255 255 255 / 0.4)" pathLength={1} strokeDasharray="1" vectorEffect="non-scaling-stroke" />
        <path data-wire d="M7 8l5-6 5 6M7 88l5 6 5-6" stroke="#FF6A13" pathLength={1} strokeDasharray="1" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* horizontal (row) */}
      <svg className="hidden h-6 w-full lg:block" viewBox="0 0 144 24" preserveAspectRatio="none" fill="none">
        <path data-wire d="M0 12H144" stroke="rgb(255 255 255 / 0.4)" pathLength={1} strokeDasharray="1" vectorEffect="non-scaling-stroke" />
        <path data-wire d="M8 7L2 12l6 5M136 7l6 5-6 5" stroke="#FF6A13" pathLength={1} strokeDasharray="1" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* moving packets: an oversized strip translated in a loop */}
      <span data-flow className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="flow-y absolute top-0 left-1/2 h-[200%] w-[3px] -translate-x-1/2 lg:hidden" />
        <span className="flow-x absolute top-1/2 left-0 hidden h-[3px] w-[200%] -translate-y-1/2 lg:block" />
      </span>
      <span
        data-wire-label
        className="label absolute left-[calc(50%+1.25rem)] w-[calc(50%-1.5rem)] text-[0.68rem] text-mute lg:top-[calc(50%+1rem)] lg:left-1/2 lg:w-full lg:-translate-x-1/2 lg:px-2 lg:text-center lg:whitespace-normal"
      >
        {label}
      </span>
    </div>
  )
}
