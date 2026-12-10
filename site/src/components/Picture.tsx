import { images, type ImageKey } from '../content'

type Props = {
  image: ImageKey
  sizes: string
  className?: string
  priority?: boolean
}

/** Self-hosted, monochrome AVIF/WebP with responsive srcset. Lazy unless priority. */
export function Picture({ image, sizes, className, priority = false }: Props) {
  const img = images[image]
  const base = `${import.meta.env.BASE_URL}images/${img.name}`
  const set = (ext: string) => img.widths.map((w) => `${base}-${w}.${ext} ${w}w`).join(', ')
  const largest = img.widths[img.widths.length - 1]

  return (
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <img
        src={`${base}-${largest}.webp`}
        alt={img.alt}
        width={img.w}
        height={img.h}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        className={className}
      />
    </picture>
  )
}
