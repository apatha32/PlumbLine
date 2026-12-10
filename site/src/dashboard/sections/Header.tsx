import { Headline } from '../../components/Headline'
import { CornerTicks } from '../../components/Drafting'
import { Count } from '../../components/Charts'
import { day, shortSha } from '../../lib/format'
import { commitUrl, data, milestones, status } from '../../lib/snapshots'
import { header } from '../copy'

export function Header() {
  const { meta } = status
  const t = data.real.totals
  const current = milestones.milestones.find((m) => m.id === milestones.current)
  const done = milestones.milestones.filter((m) => m.status === 'done').length
  return (
    <section id="top" aria-labelledby="dash-title" className="relative overflow-hidden bg-ink">
      <div className="blueprint-grid absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 pt-36 pb-20 md:px-8 md:pt-44 md:pb-28">
        <p data-reveal className="label text-[0.7rem] text-mute">
          {header.eyebrow}
        </p>
        <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:items-end">
          <Headline
            as="h1"
            id="dash-title"
            lines={header.lines}
            className="text-[clamp(3rem,9vw,8.5rem)] leading-[0.9] font-semibold tracking-[-0.045em] lg:col-span-7"
          />
          <p data-reveal className="max-w-md text-lg leading-relaxed text-mute lg:col-span-5">
            {header.intro}
          </p>
        </div>

        <div data-reveal className="glass relative mt-14 grid gap-px overflow-hidden rounded-3xl md:grid-cols-4">
          <CornerTicks className="text-white/20" />
          <div className="p-6 md:col-span-1">
            <p className="label text-[0.65rem] text-mute">{header.current}</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight">
              {current ? current.id : '—'}
              <span className="block text-base font-medium text-mute">{current?.title}</span>
            </p>
            <p className="mt-3 text-xs text-mute">
              {done} of {milestones.milestones.length} milestones done
            </p>
          </div>
          <div className="border-t border-white/10 p-6 md:col-span-2 md:border-t-0 md:border-l">
            <p className="label text-[0.65rem] text-mute">Real pages ingested</p>
            {/* The one hero figure on this page */}
            <p className="mt-3 text-[clamp(3rem,6vw,4.5rem)] leading-none font-semibold tracking-tight">
              <Count value={t.pages} />
            </p>
            <p className="mt-3 text-sm text-mute">
              from {t.files} public files across {data.real.projects.length} projects ·{' '}
              <Count value={t.sections} /> spec sections · <Count value={t.questions} /> bidder Q&amp;A
            </p>
          </div>
          <div className="border-t border-white/10 p-6 md:col-span-1 md:border-t-0 md:border-l">
            <p className="label text-[0.65rem] text-mute">{header.updated}</p>
            <p className="mt-3 text-lg font-semibold tracking-tight">{day(meta.generated_at)}</p>
            <p className="mt-1 text-sm text-mute">
              {header.commit}{' '}
              <a
                href={commitUrl(meta.commit)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-paper underline decoration-white/25 underline-offset-4 hover:decoration-accent"
              >
                {shortSha(meta.commit)}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
            <p className="mt-3 text-xs leading-relaxed text-mute">
              {header.source} <code className="font-mono text-[0.7rem] text-paper/80">{header.command}</code>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
