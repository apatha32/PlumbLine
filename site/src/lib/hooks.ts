import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { finePointer, gsap, prefersReducedMotion } from './motion'

/** Runs a GSAP setup scoped to a ref and reverts it on unmount. */
export function useGsap<T extends HTMLElement>(setup: (el: T, reduced: boolean) => void | (() => void), deps: unknown[] = []) {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let cleanup: void | (() => void)
    const ctx = gsap.context(() => {
      cleanup = setup(el, prefersReducedMotion())
    }, el)
    return () => {
      cleanup?.()
      ctx.revert()
    }
    // deps are forwarded from the caller on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

/** Magnetic pull toward the pointer. Fine pointers only, never with reduced motion. */
export function useMagnetic<T extends HTMLElement>(strength = 0.25): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion() || !finePointer()) return
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' })
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      x((e.clientX - (r.left + r.width / 2)) * strength)
      y((e.clientY - (r.top + r.height / 2)) * strength)
    }
    const leave = () => {
      x(0)
      y(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [strength])
  return ref
}

/** Gentle 3D tilt plus a specular highlight that follows the pointer (.glass-spec). */
export function useTilt<T extends HTMLElement>(maxDeg = 4): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !finePointer()) return
    const reduced = prefersReducedMotion()
    const rx = reduced ? null : gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' })
    const ry = reduced ? null : gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' })
    if (!reduced) gsap.set(el, { transformPerspective: 900 })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width
      const py = (e.clientY - r.top) / r.height
      el.style.setProperty('--mx', `${px * 100}%`)
      el.style.setProperty('--my', `${py * 100}%`)
      el.style.setProperty('--spec-o', '1')
      rx?.((0.5 - py) * maxDeg)
      ry?.((px - 0.5) * maxDeg)
    }
    const leave = () => {
      el.style.setProperty('--spec-o', '0')
      rx?.(0)
      ry?.(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [maxDeg])
  return ref
}
