import { day } from '../../lib/format'
import { activity } from '../../lib/snapshots'
import { sections } from '../copy'
import { Section } from './Section'

const c = sections.activity

export function Activity() {
  return (
    <Section id="activity" copy={c} tone="paper">
      <ol className="space-y-10">
        {activity.groups.map((g) => (
          <li key={g.milestone} data-reveal className="grid gap-4 md:grid-cols-12">
            <h3 className="text-2xl font-semibold tracking-tight md:col-span-3">
              {g.milestone}
              <span className="mt-1 block text-sm font-normal text-mute-dark">{g.commits.length} commits</span>
            </h3>
            <ol className="glass-paper divide-y divide-ink/10 rounded-3xl md:col-span-9">
              {g.commits.map((cm) => (
                <li key={cm.sha} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-baseline sm:gap-4">
                  <a
                    href={cm.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 font-mono text-sm text-accent-ink underline decoration-ink/20 underline-offset-4 hover:decoration-ink"
                  >
                    {cm.sha}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                  <span className="flex-1 leading-snug">{cm.subject}</span>
                  <time dateTime={cm.date} className="shrink-0 text-xs text-mute-dark">
                    {day(cm.date)}
                  </time>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </Section>
  )
}
