import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const finePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches

/** Lenis smooth scroll driven by GSAP's ticker so ScrollTrigger stays in sync. */
export function initSmoothScroll() {
  if (prefersReducedMotion()) return () => {}

  const lenis = new Lenis({ duration: 1.1, anchors: { offset: -88 } })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)

  return () => {
    gsap.ticker.remove(tick)
    lenis.destroy()
  }
}

/**
 * Page-wide reveals:
 * - [data-lines] blocks: masked, staggered line-by-line headline reveal.
 * - [data-reveal] elements: fade up in batches as they enter.
 * Reduced motion keeps simple fades with no movement.
 */
export function initReveals(root: HTMLElement) {
  const reduced = prefersReducedMotion()

  const ctx = gsap.context(() => {
    gsap.utils.toArray<HTMLElement>('[data-lines]').forEach((block) => {
      const lines = block.querySelectorAll('.line-mask > span')
      gsap.from(lines, {
        ...(reduced ? { opacity: 0, duration: 0.6 } : { yPercent: 115, duration: 1.15, ease: 'power4.out', stagger: 0.09 }),
        scrollTrigger: { trigger: block, start: 'top 88%', once: true },
      })
    })

    gsap.set('[data-reveal]', reduced ? { opacity: 0 } : { opacity: 0, y: 28 })
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, { opacity: 1, y: 0, duration: reduced ? 0.5 : 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
    })
  }, root)

  return () => ctx.revert()
}
