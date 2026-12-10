import { milestones, type MilestoneStatus } from '../../lib/snapshots'
import { sections } from '../copy'
import { Section } from './Section'

const c = sections.milestones

const chip: Record<MilestoneStatus, { text: string; cls: string }> = {
  done: { text: 'Done', cls: 'bg-accent text-ink' },
  in_progress: { text: 'In progress', cls: 'border border-accent text-accent' },
  planned: { text: 'Planned', cls: 'border border-white/20 text-mute' },
}

export function Milestones() {
  return (
    <Section id="milestones" copy={c}>
      <ol className="grid gap-4 md:grid-cols-2">
        {milestones.milestones.map((m) => {
          const s = chip[m.status]
          const current = m.id === milestones.current
          return (
            <li
              key={m.id}
              data-reveal
              className={`glass relative flex flex-col rounded-3xl p-6 ${current ? 'ring-1 ring-accent/60' : ''}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="label text-[0.65rem] text-mute">
                    {m.id}
                    {current && <span className="ml-2 text-accent">· next</span>}
                  </p>
                  <h3 className="mt-1 text-2xl font-semibold tracking-tight">{m.title}</h3>
                </div>
                <span className={`label shrink-0 rounded-full px-2.5 py-1 text-[0.65rem] ${s.cls}`}>
                  {/* the status word is the label: colour is never the only signal */}
                  {m.status === 'done' && <span aria-hidden>✓ </span>}
                  {s.text}
                </span>
              </div>
              <p className="mt-3 leading-relaxed text-mute">{m.summary}</p>
              <dl className="mt-5 space-y-4 border-t border-dashed border-white/15 pt-5 text-sm">
                <div>
                  <dt className="label text-[0.65rem] text-mute">{c.exit}</dt>
                  <dd className="mt-1 leading-relaxed">{m.exit}</dd>
                </div>
                <div>
                  <dt className="label text-[0.65rem] text-mute">{c.evidence}</dt>
                  <dd className="mt-1">
                    {m.evidence.length ? (
                      <ul className="space-y-1">
                        {m.evidence.map((e) => (
                          <li key={e.href}>
                            <a
                              href={e.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline decoration-accent/60 underline-offset-4 hover:decoration-accent"
                            >
                              {e.label}
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-mute">{c.noEvidence}</span>
                    )}
                  </dd>
                </div>
                {m.adrs.length > 0 && (
                  <div>
                    <dt className="label text-[0.65rem] text-mute">{c.adrs}</dt>
                    <dd className="mt-1 flex flex-wrap gap-1.5">
                      {m.adrs.map((n) => (
                        <a
                          key={n}
                          href={`#adr-${n}`}
                          className="rounded-full border border-white/15 px-2 py-0.5 font-mono text-xs text-mute hover:border-accent hover:text-paper"
                        >
                          ADR-{n}
                        </a>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </li>
          )
        })}
      </ol>
    </Section>
  )
}
