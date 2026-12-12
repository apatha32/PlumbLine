import { buildStatus } from '../content'
import { ArrowIcon } from '../components/Buttons'
import { Count } from '../components/Charts'
import { day, shortSha } from '../lib/format'
import { commitUrl, status } from '../lib/snapshots'

/** Compact strip under the hero: where the build is, from the same snapshot as the dashboard. */
export function BuildStatus() {
  const { meta } = status
  return (
    <section aria-labelledby="build-status-title" className="relative bg-ink">
      <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
        <div data-reveal className="glass rounded-3xl p-5 md:p-6">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <h2 id="build-status-title" className="label flex items-center gap-2 text-[0.7rem] text-mute">
                <span className="relative flex size-2" aria-hidden>
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-2 rounded-full bg-accent" />
                </span>
                {buildStatus.label}
              </h2>
              <p className="mt-3 text-xl font-semibold tracking-tight">
                <span className="text-mute">{buildStatus.current}: </span>
                {status.current_milestone} · {status.current_title}
              </p>
              <p className="mt-1 text-sm text-mute">
                {buildStatus.updated} {day(meta.generated_at)} ·{' '}
                <a
                  href={commitUrl(meta.commit)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono underline decoration-white/25 underline-offset-4 hover:decoration-accent"
                >
                  {shortSha(meta.commit)}
                  <span className="sr-only"> (commit, opens in a new tab)</span>
                </a>
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-3 lg:col-span-6">
              {status.headline.map((h) => (
                <div key={h.label} className="rounded-2xl border border-white/10 p-3 md:p-4">
                  <dt className="text-[0.7rem] leading-snug text-mute md:text-xs">{h.label}</dt>
                  <dd className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
                    <Count value={h.value} />
                  </dd>
                </div>
              ))}
            </dl>
            <div className="lg:col-span-2 lg:text-right">
              <a
                href={`${import.meta.env.BASE_URL}dashboard/`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 text-sm font-medium text-ink transition-colors hover:bg-white"
              >
                {buildStatus.cta}
                <ArrowIcon />
              </a>
            </div>
          </div>
          <p className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-white/10 pt-4 text-sm">
            <span className="font-medium">{buildStatus.app.label}</span>
            <span className="text-mute">—</span>
            <span className="text-accent">{buildStatus.app.state}</span>
            <span className="basis-full text-xs text-mute sm:basis-auto sm:before:mr-2 sm:before:content-['·']">
              {buildStatus.app.detail}
            </span>
          </p>
          <p className="mt-3 text-xs text-mute">{buildStatus.note}</p>
        </div>
      </div>
    </section>
  )
}
