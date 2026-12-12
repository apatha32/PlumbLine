import { FEATURES, isLive } from '@/lib/features'
import { MilestoneTag, cx } from './ui'

/** Which features are live and which are coming, from docs/milestones.json. */
export function ModelStatus({ compact = false }: { compact?: boolean }) {
  const live = FEATURES.filter((f) => isLive(f.milestone))
  return (
    <section aria-labelledby="model-status" className="rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-4 py-2.5">
        <h2 id="model-status" className="text-sm font-semibold">
          Model status
        </h2>
        <p className="text-xs text-fg-mute">
          {live.length} of {FEATURES.length} live · the rest arrive milestone by milestone
        </p>
      </div>
      <ul className={cx('grid gap-px bg-border', compact ? 'sm:grid-cols-2 lg:grid-cols-5' : 'sm:grid-cols-2 lg:grid-cols-5')}>
        {FEATURES.map((f) => {
          const on = isLive(f.milestone)
          return (
            <li key={f.id} className="bg-surface px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className={cx('flex items-center gap-1.5 text-sm font-medium', !on && 'text-fg-mute')}>
                  <span aria-hidden className={cx('size-1.5 rounded-full', on ? 'bg-accent' : 'border border-border-strong')} />
                  {f.name}
                </span>
                <MilestoneTag milestone={f.milestone} />
              </div>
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
