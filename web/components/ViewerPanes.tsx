'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cx } from './ui'

type Box = [number, number, number, number]

/**
 * Page image and extracted text side by side (stacked tabs on small screens). The cited span is boxed on
 * the image and marked in the text, and both scroll to it. ← and → turn pages.
 */
export function ViewerPanes({
  image,
  boxes,
  text,
  prevHref,
  nextHref,
  imageNote,
}: {
  image: { src: string; width: number; height: number; alt: string } | null
  boxes: Box[]
  text: ReactNode
  prevHref: string | null
  nextHref: string | null
  imageNote: string
}) {
  const [tab, setTab] = useState<'page' | 'text'>('page')
  const [zoom, setZoom] = useState(1)
  const imageBox = useRef<HTMLDivElement>(null)
  const textBox = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select')) return
      if (e.key === 'ArrowLeft' && prevHref) router.push(prevHref)
      if (e.key === 'ArrowRight' && nextHref) router.push(nextHref)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prevHref, nextHref, router])

  // Bring the highlight into view in each pane (not the window).
  useEffect(() => {
    for (const pane of [imageBox.current, textBox.current]) {
      const mark = pane?.querySelector<HTMLElement>('[data-hl]')
      if (!pane || !mark) continue
      const top = mark.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop
      pane.scrollTo({ top: Math.max(0, top - pane.clientHeight / 3) })
      const left = mark.getBoundingClientRect().left - pane.getBoundingClientRect().left + pane.scrollLeft
      if (left > pane.clientWidth * 0.8) pane.scrollTo({ left: Math.max(0, left - pane.clientWidth / 2), top: pane.scrollTop })
    }
  }, [zoom, tab, boxes])

  const tabBtn = (t: 'page' | 'text', label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => setTab(t)}
      className={cx('flex-1 rounded-md px-3 py-1.5 text-sm', tab === t ? 'bg-fg text-bg' : 'text-fg-mute')}
    >
      {label}
    </button>
  )

  return (
    <>
      <div role="tablist" aria-label="Show" className="mb-3 flex rounded-lg border border-border p-0.5 lg:hidden">
        {tabBtn('page', 'Page')}
        {tabBtn('text', 'Text')}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-label="Page image" className={cx('min-w-0 rounded-xl border border-border bg-surface', tab !== 'page' && 'hidden lg:block')}>
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2 text-xs text-fg-mute">
            <span>{imageNote}</span>
            {image && (
              <span className="flex items-center gap-1">
                <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(1, z - 0.5))} disabled={zoom <= 1} className="grid size-7 place-items-center rounded border border-border disabled:opacity-40">
                  −
                </button>
                <span className="w-10 text-center tabular-nums" aria-live="polite">
                  {Math.round(zoom * 100)}%
                </span>
                <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(4, z + 0.5))} disabled={zoom >= 4} className="grid size-7 place-items-center rounded border border-border disabled:opacity-40">
                  +
                </button>
              </span>
            )}
          </div>
          <div ref={imageBox} className="h-[70vh] overflow-auto bg-surface-2" data-testid="page-image-pane">
            {image ? (
              <div className="relative mx-auto bg-white" style={{ width: `${zoom * 100}%`, aspectRatio: `${image.width} / ${image.height}` }}>
                {/* Plain img: the file is already a sized WebP in Storage. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.src} alt={image.alt} width={image.width} height={image.height} className="block h-auto w-full" />
                {boxes.map(([x0, y0, x1, y1], i) => (
                  <span
                    key={i}
                    data-hl={i === 0 ? '' : undefined}
                    aria-hidden
                    className="enter pointer-events-none absolute rounded-[2px] bg-accent/25 ring-2 ring-accent"
                    style={{ left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%` }}
                  />
                ))}
              </div>
            ) : (
              <div className="grid h-full place-items-center p-6 text-center text-sm text-fg-mute">{imageNote}</div>
            )}
          </div>
        </section>
        <section aria-label="Extracted text" className={cx('min-w-0 rounded-xl border border-border bg-surface', tab !== 'text' && 'hidden lg:block')}>
          {text && <div ref={textBox} className="h-[calc(70vh+2.5rem)] overflow-auto">{text}</div>}
        </section>
      </div>
    </>
  )
}
