import { FEATURES, isLive } from '@/lib/features'
import { MilestoneTag, cx } from './ui'

/**
 * Which features are live and which are coming, from docs/milestones.json. Laid out like the launch
 * page's layer cards: live ones carry the orange rim, coming ones are dashed outlines.
 */
export function ModelStatus({ compact = false }: { compact?: boolean }) {
  const live = FEATURES.filter((f) => isLive(f.milestone))
  return (
    <section aria-labelledby="model-status">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 id="model-status" className="text-xl font-semibold tracking-tight">
          Model status
        </h2>
        <span aria-hidden className="h-px min-w-6 flex-1 bg-border-strong" />
        <p className="label text-fg-mute">
          {live.length} of {FEATURES.length} live
        </p>
      </div>
      <ul className={cx('grid grid-cols-2 gap-2.5 sm:gap-3', compact ? 'lg:grid-cols-5' : 'lg:grid-cols-5')}>
        {FEATURES.map((f, i) => {
          const on = isLive(f.milestone)
          return (
            <li
              key={f.id}
              className={cx(
                'rounded-2xl px-3.5 py-3.5 sm:px-4 sm:py-4',
                on ? 'sheet rim' : 'border border-dashed border-border-strong bg-bg/40',
              )}
            >
              <div className="label flex items-center justify-between gap-2 text-[0.625rem] text-fg-mute">
                <span className="tabular-nums">
                  {String(i + 1).padStart(2, '0')}{' '}
                  <span className={on ? 'text-accent-fg' : undefined}>{on ? 'Live' : 'Coming'}</span>
                </span>
                <MilestoneTag milestone={f.milestone} />
              </div>
              <p className={cx('mt-3 text-[0.9375rem] font-semibold tracking-tight', !on && 'text-fg-mute')}>{f.name}</p>
              <p className="mt-1 text-xs leading-snug text-fg-mute">
                <span className="sr-only">{on ? 'Live. ' : `Coming in ${f.milestone}. `}</span>
                {f.note}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
