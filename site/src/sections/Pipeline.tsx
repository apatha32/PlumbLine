import { pipeline } from '../content'
import { SectionHeader } from '../components/SectionHeader'
import { useGsap } from '../lib/hooks'
import { gsap } from '../lib/motion'

const PACKETS = 4

/**
 * Messy docs → Clean & structure → ML models → Agent → PM brief.
 * Desktop: section pins and the scroll position scrubs data packets along a horizontal track.
 * Mobile: same idea on a vertical track, no pin.
 * Reduced motion: no scrub; everything is shown lit.
 */
export function Pipeline() {
  const n = pipeline.steps.length

  const ref = useGsap<HTMLElement>((el, reduced) => {
    const q = gsap.utils.selector(el)
    const nodes = q('[data-node]')
    const setActive = (count: number) =>
      nodes.forEach((node, i) => node.toggleAttribute('data-active', i < count))

    if (reduced) {
      setActive(n)
      gsap.set(q('[data-fill]'), { scaleX: 1, scaleY: 1 })
      return
    }

    const mm = gsap.matchMedia()
    mm.add({ desktop: '(min-width: 768px)', mobile: '(max-width: 767.98px)' }, (ctx) => {
      const horizontal = Boolean(ctx.conditions?.desktop)
      const track = el.querySelector<HTMLElement>('[data-track]')!
      const fill = q('[data-fill]')
      const packets = q('[data-packet]')
      let length = 0
      let stops: number[] = []
      const measure = () => {
        if (horizontal) {
          track.style.height = ''
          length = track.offsetWidth
          stops = nodes.map((_, i) => (i / (n - 1)) * length)
        } else {
          // cards differ in height: run the track from the first marker to the last
          stops = nodes.map((node) => node.offsetTop - nodes[0].offsetTop)
          length = stops[n - 1]
          track.style.height = `${length}px`
        }
      }
      measure()

      const setters = packets.map((p) => gsap.quickSetter(p, horizontal ? 'x' : 'y', 'px'))
      const fades = packets.map((p) => gsap.quickSetter(p, 'opacity'))
      let lastActive = -1

      const render = (progress: number) => {
        gsap.set(fill, horizontal ? { scaleX: progress, scaleY: 1 } : { scaleY: progress, scaleX: 1 })
        packets.forEach((_, k) => {
          const pk = gsap.utils.clamp(0, 1, progress * 1.2 - k * 0.07)
          setters[k](pk * length)
          fades[k](pk <= 0 || pk >= 1 ? 0 : 1 - k * 0.18)
        })
        // a node lights up once the lead packet reaches it
        const lead = gsap.utils.clamp(0, 1, progress * 1.2) * length
        const active = stops.filter((stop) => stop <= lead + 1).length
        if (active !== lastActive) {
          setActive(active)
          lastActive = active
        }
      }

      gsap.timeline({
        scrollTrigger: {
          trigger: horizontal ? q('[data-stage]')[0] : track,
          start: horizontal ? 'center 55%' : 'top 70%',
          end: horizontal ? '+=140%' : 'bottom 45%',
          pin: horizontal ? q('[data-stage]')[0] : false,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onRefresh: measure,
          onUpdate: (self) => render(self.progress),
        },
      })
      render(0)
    })
    return () => mm.revert()
  })

  return (
    <section ref={ref} id="how-it-works" aria-labelledby="pipeline-title" className="relative bg-ink">
      <div className="blueprint-grid absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 pt-24 md:px-8 md:pt-36">
        <SectionHeader
          index="02"
          label={pipeline.label}
          sheet={pipeline.sheet}
          lines={pipeline.headlineLines}
          intro={pipeline.intro}
          headingId="pipeline-title"
        />
      </div>

      <div data-stage className="relative mx-auto max-w-7xl px-5 pb-24 md:px-8 md:pt-6 md:pb-36">
        <div className="relative w-full pl-10 md:pl-0">
          {/* Track: vertical on mobile (left edge), horizontal on desktop (through node markers) */}
          <div
            data-track
            aria-hidden
            className="absolute top-3 bottom-3 left-[11px] w-px bg-white/12 md:top-[11px] md:right-[10%] md:bottom-auto md:left-[10%] md:h-px md:w-auto"
          >
            <div data-fill className="absolute inset-0 origin-top bg-accent md:origin-left" />
            {Array.from({ length: PACKETS }, (_, k) => (
              <span
                key={k}
                data-packet
                className="absolute -top-[3px] -left-[3px] size-[7px] rounded-[2px] bg-accent opacity-0 shadow-[0_0_12px_2px_rgb(255_106_19/0.6)]"
              />
            ))}
          </div>

          <ol className="grid gap-6 md:grid-cols-5 md:gap-4">
          {pipeline.steps.map((s, i) => (
            <li key={s.id} data-node className="group/node relative md:pt-10 md:text-center">
              <span
                aria-hidden
                className="absolute top-0 -left-10 flex size-6 items-center justify-center rounded-full border border-white/20 bg-ink transition-colors duration-500 group-data-[active]/node:border-accent md:left-1/2 md:-translate-x-1/2"
              >
                <span className="size-2 rounded-full bg-white/25 transition-colors duration-500 group-data-[active]/node:bg-accent" />
              </span>
              <div className="glass rounded-2xl p-5 opacity-80 transition-[opacity,box-shadow] duration-500 group-data-[active]/node:opacity-100 group-data-[active]/node:shadow-[inset_0_2px_0_0_rgb(255_106_19/0.7)] md:min-h-[15rem]">
                <span className="label flex justify-between text-[0.65rem] text-mute md:justify-center md:gap-3">
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-accent">{s.code}</span>
                </span>
                <h3 className="mt-4 text-xl font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-mute">{s.detail}</p>
              </div>
            </li>
          ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
