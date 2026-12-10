import type { ImageKey } from '../content'
import { Picture } from '../components/Picture'
import { useGsap } from '../lib/hooks'
import { gsap } from '../lib/motion'

type Props = { image: ImageKey; caption: string; statement: string }

/** Full-bleed photo between sections, with parallax (disabled for reduced motion). */
export function Divider({ image, caption, statement }: Props) {
  const ref = useGsap<HTMLElement>((el, reduced) => {
    if (reduced) return
    gsap.fromTo(
      el.querySelector('[data-parallax]'),
      { yPercent: -10 },
      { yPercent: 10, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } },
    )
  })

  return (
    <section ref={ref} aria-label={caption} className="grain relative isolate h-[70svh] min-h-[420px] overflow-hidden">
      <div data-parallax className="absolute -inset-y-[12%] inset-x-0 -z-10">
        <Picture image={image} sizes="100vw" className="size-full object-cover" />
      </div>
      <div className="duotone" />
      <div className="absolute inset-0 z-[1] bg-gradient-to-b from-paper/0 via-ink/40 to-ink" />
      <div className="relative z-[3] mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-14 md:px-8">
        <p className="label text-paper/80" data-reveal>
          {caption}
        </p>
        <p
          data-reveal
          className="mt-4 max-w-3xl text-[clamp(1.75rem,4vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.03em]"
        >
          {statement}
        </p>
      </div>
    </section>
  )
}
