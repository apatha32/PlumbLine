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

/**
 * Chart motion for the Build Dashboard and the launch page's status strip:
 * - [data-grow] bars grow from their baseline (scaleX from 0) when the chart scrolls in.
 * - [data-count] numbers count up to their final value, which is already in the markup
 *   (so no-JS readers and screen readers see the real number; the animated copy is aria-hidden).
 * Reduced motion: nothing moves; final values render as-is.
 */
export function initCharts(root: HTMLElement) {
  if (prefersReducedMotion()) return () => {}
  const fmt = new Intl.NumberFormat('en-US')

  const ctx = gsap.context(() => {
    gsap.utils.toArray<HTMLElement>('[data-grow]').forEach((bar) => {
      gsap.from(bar, {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 1.1,
        ease: 'power3.out',
        delay: Number(bar.dataset.growDelay ?? 0),
        scrollTrigger: { trigger: bar, start: 'top 92%', once: true },
      })
    })
    gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
      const target = Number(el.dataset.count)
      if (!Number.isFinite(target)) return
      const decimals = Number(el.dataset.decimals ?? 0)
      const state = { v: 0 }
      const render = () => {
        el.textContent = decimals ? state.v.toFixed(decimals) : fmt.format(Math.round(state.v))
      }
      render()
      gsap.to(state, {
        v: target,
        duration: 1.6,
        ease: 'power2.out',
        onUpdate: render,
        onComplete: render,
        scrollTrigger: { trigger: el, start: 'top 95%', once: true },
      })
    })
  }, root)

  return () => ctx.revert()
}
