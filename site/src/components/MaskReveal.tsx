import { Picture } from './Picture'
import type { ImageKey } from '../content'
import { useGsap } from '../lib/hooks'
import { gsap } from '../lib/motion'

type Props = {
  image: ImageKey
  sizes: string
  className?: string
  /** Colour of the panel that wipes away. Match the section background. */
  cover?: 'ink' | 'paper'
  caption?: string
}

/**
 * Image revealed by a wipe on scroll. The wipe is a cover panel scaling away
 * (transform only) while the photo settles from a slight zoom.
 */
export function MaskReveal({ image, sizes, className = '', cover = 'ink', caption }: Props) {
  const ref = useGsap<HTMLElement>((el, reduced) => {
    const q = gsap.utils.selector(el)
    const st = { trigger: el, start: 'top 82%', once: true }
    if (reduced) {
      gsap.set(q('[data-cover]'), { display: 'none' })
      gsap.from(q('img'), { opacity: 0, duration: 0.8, scrollTrigger: st })
      return
    }
    gsap
      .timeline({ scrollTrigger: st })
      .to(q('[data-cover]'), { scaleY: 0, duration: 1.3, ease: 'expo.inOut' })
      .from(q('img'), { scale: 1.25, duration: 1.8, ease: 'expo.out' }, 0.15)
  })

  return (
    <figure ref={ref} className={`relative overflow-hidden rounded-3xl ${className}`}>
      <div className="grain relative size-full">
        <Picture image={image} sizes={sizes} className="size-full object-cover" />
        <div className="duotone opacity-15" />
      </div>
      <div
        data-cover
        aria-hidden
        className={`absolute inset-0 z-10 origin-top ${cover === 'ink' ? 'bg-ink' : 'bg-paper'}`}
      />
      {caption && (
        <figcaption className="label absolute top-4 left-4 z-[3] rounded-full bg-ink/60 px-3 py-1.5 text-[0.65rem] text-paper/90 backdrop-blur">
          {caption}
        </figcaption>
      )}
    </figure>
  )
}
