/**
 * Hand-built charts for the Build Dashboard (ADR-032): HTML marks, no chart library.
 * Specs follow the dataviz method: thin bars with a rounded data end and a square baseline, 2px
 * surface gaps between touching marks, text in text tokens (never the series colour), a legend for
 * two or more series, a hover/focus tooltip on every mark, and a table view for every chart.
 * Motion comes from initCharts ([data-grow], [data-count]); with reduced motion nothing moves.
 */
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { num } from '../lib/format'

/** Series colours on ink. Identity always comes with a legend or label, never colour alone. */
const SERIES = {
  paper: 'bg-paper-2',
  accent: 'bg-accent',
  mute: 'bg-chart-mute',
} as const
export type SeriesColor = keyof typeof SERIES
const INSIDE_TEXT: Record<SeriesColor, string> = { paper: 'text-ink', accent: 'text-ink', mute: 'text-paper' }

/** A number that counts up when scrolled into view. The real value is in the markup for everyone. */
export function Count({ value, decimals = 0, className = '' }: { value: number; decimals?: number; className?: string }) {
  const shown = decimals ? value.toFixed(decimals) : num(value)
  return (
    <span className={className}>
      <span aria-hidden data-count={value} data-decimals={decimals || undefined}>
        {shown}
      </span>
      <span className="sr-only">{shown}</span>
    </span>
  )
}

/** Tooltip on hover and keyboard focus. The mark itself carries the same text as its accessible name. */
function Tip({
  text,
  children,
  className = '',
  style,
  align = 'center',
}: {
  text: string
  children: ReactNode
  className?: string
  style?: CSSProperties
  align?: 'start' | 'center' | 'end'
}) {
  const place = align === 'start' ? 'left-0' : align === 'end' ? 'right-0' : 'left-1/2 -translate-x-1/2'
  return (
    <span tabIndex={0} aria-label={text} style={style} className={`group/tip relative block outline-none focus-visible:ring-2 focus-visible:ring-accent ${className}`}>
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute bottom-[calc(100%+8px)] z-20 hidden w-max max-w-[min(16rem,80vw)] rounded-lg bg-paper px-2.5 py-1.5 text-xs leading-snug font-medium text-ink shadow-lg group-hover/tip:block group-focus-visible/tip:block ${place}`}
      >
        {text}
      </span>
    </span>
  )
}

export function Legend({ items, className = '' }: { items: { label: string; color: SeriesColor }[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-mute ${className}`}>
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span aria-hidden className={`inline-block size-2.5 rounded-[3px] ${SERIES[i.color]}`} />
          {i.label}
        </li>
      ))}
    </ul>
  )
}

export type Part = { label: string; value: number; color: SeriesColor }

/**
 * Tall segmented bar: one whole split into parts (28px, 4px corners, 2px gaps).
 * A part's share prints inside only when the block is wide enough; the legend names the parts.
 */
export function SegmentedBar({ parts, label }: { parts: Part[]; label: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0)
  const shown = parts.filter((p) => p.value > 0)
  const summary = `${label}: ${parts.map((p) => `${p.label} ${num(p.value)} (${share(p.value, total)})`).join(', ')}`
  return (
    <div role="img" aria-label={summary}>
      <div data-grow className="flex h-7 w-full gap-[2px]">
        {shown.map((p, i) => {
          const fraction = p.value / total
          return (
            <Tip
              key={p.label}
              align={i === 0 ? 'start' : i === shown.length - 1 ? 'end' : 'center'}
              text={`${p.label}: ${num(p.value)} of ${num(total)} pages (${share(p.value, total)})`}
              className="h-full min-w-[3px] rounded-[4px]"
              style={{ flex: `${fraction} 1 0%` }}
            >
              <span
                className={`flex h-full w-full items-center rounded-[4px] px-2 text-[0.7rem] font-semibold ${SERIES[p.color]} ${INSIDE_TEXT[p.color]}`}
              >
                {fraction >= 0.14 ? share(p.value, total) : null}
              </span>
            </Tip>
          )
        })}
      </div>
    </div>
  )
}

const share = (v: number, total: number) => {
  if (!total) return '0%'
  const p = (100 * v) / total
  return p > 0 && p < 1 ? '<1%' : `${Math.round(p)}%`
}

/** Horizontal bar with its value at the tip. Single series, so no legend. */
export function Bar({
  value,
  max,
  valueLabel,
  tip,
  color = 'accent',
  delay = 0,
}: {
  value: number
  max: number
  valueLabel: string
  tip: string
  color?: SeriesColor
  delay?: number
}) {
  const width = max ? Math.max(0, Math.min(1, value / max)) * 100 : 0
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-2.5 flex-1 rounded-r-[4px] bg-white/6">
        <Tip text={tip} align="start" className="h-full rounded-r-[4px]">
          <span
            data-grow
            data-grow-delay={delay}
            className={`block h-full rounded-r-[4px] ${SERIES[color]}`}
            style={{ width: `${width}%` }}
          />
        </Tip>
      </div>
      <span className="w-12 shrink-0 text-right text-sm font-medium tabular-nums text-paper">{valueLabel}</span>
    </div>
  )
}

/** Progress toward a target. The unfilled track is a lighter step of the same ink. */
export function Meter({
  done,
  target,
  tone = 'dark',
  label,
}: {
  done: number
  target: number
  tone?: 'dark' | 'paper'
  label: string
}) {
  const fraction = target ? Math.min(1, done / target) : 0
  const track = tone === 'dark' ? 'bg-white/10' : 'bg-ink/10'
  const fill = tone === 'dark' ? 'bg-accent' : 'bg-ink'
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={target}
      aria-valuenow={done}
      aria-valuetext={`${num(done)} of ${num(target)}`}
      className={`h-2 w-full overflow-hidden rounded-full ${track}`}
    >
      {fraction > 0 && (
        <span data-grow className={`block h-full rounded-full ${fill}`} style={{ width: `${fraction * 100}%` }} />
      )}
    </div>
  )
}

/** The table behind a chart, one click away. */
export function TableView({
  caption,
  columns,
  rows,
  tone = 'dark',
}: {
  caption: string
  columns: string[]
  rows: (string | number)[][]
  tone?: 'dark' | 'paper'
}) {
  const line = tone === 'dark' ? 'border-white/10' : 'border-ink/15'
  const mute = tone === 'dark' ? 'text-mute' : 'text-mute-dark'
  return (
    <details className="group/table mt-5">
      <summary className={`label inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[0.65rem] ${line} ${mute} hover:text-current`}>
        <span aria-hidden className="transition-transform group-open/table:rotate-90">›</span>
        View as table
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className={`border-b ${line}`}>
              {columns.map((c) => (
                <th key={c} scope="col" className={`py-2 pr-4 font-medium ${mute}`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className={`border-b ${line} last:border-0`}>
                {r.map((c, j) => (
                  <td key={j} className={`py-2 pr-4 ${typeof c === 'number' ? 'tabular-nums' : ''}`}>
                    {typeof c === 'number' ? num(c) : c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

/** Accessible tabs (arrow keys move between tabs; panels are labelled by their tab). */
export function Tabs({
  tabs,
  tone = 'dark',
  label,
}: {
  tabs: { id: string; label: ReactNode; panel: ReactNode }[]
  tone?: 'dark' | 'paper'
  label: string
}) {
  const [active, setActive] = useState(0)
  const base = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (active + step + tabs.length) % tabs.length
    setActive(next)
    refs.current[next]?.focus()
  }
  const on = tone === 'dark' ? 'bg-paper text-ink' : 'bg-ink text-paper'
  const off = tone === 'dark' ? 'text-mute hover:text-paper' : 'text-mute-dark hover:text-ink'
  return (
    <div>
      <div role="tablist" aria-label={label} onKeyDown={onKey} className="glass inline-flex rounded-full p-1">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${t.id}`}
            aria-selected={i === active}
            aria-controls={`${base}-panel-${t.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${i === active ? on : off}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${base}-panel-${t.id}`}
          aria-labelledby={`${base}-tab-${t.id}`}
          hidden={i !== active}
          tabIndex={0}
          className="mt-8 outline-none"
        >
          {t.panel}
        </div>
      ))}
    </div>
  )
}
