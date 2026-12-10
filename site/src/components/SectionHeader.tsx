import { Headline } from './Headline'

type Props = {
  index: string
  label: string
  sheet: string
  lines: readonly string[]
  intro?: string
  tone?: 'dark' | 'paper'
  headingId: string
}

/** Mono label row styled like a drawing title strip, then the big headline. */
export function SectionHeader({ index, label, sheet, lines, intro, tone = 'dark', headingId }: Props) {
  const mute = tone === 'dark' ? 'text-mute' : 'text-mute-dark'
  const rule = tone === 'dark' ? 'bg-white/15' : 'bg-ink/15'
  return (
    <header className="mb-14 md:mb-20">
      <div className={`label flex items-center gap-4 ${mute}`} data-reveal>
        <span>({index})</span>
        <span>{label}</span>
        <span aria-hidden className={`h-px flex-1 ${rule}`} />
        <span aria-label={`Sheet ${sheet}`}>{sheet}</span>
      </div>
      <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end">
        <Headline
          id={headingId}
          lines={lines}
          className="text-[clamp(2.5rem,6.4vw,6rem)] leading-[0.95] font-semibold tracking-[-0.035em] md:col-span-8"
        />
        {intro && (
          <p data-reveal className={`max-w-md text-lg leading-relaxed md:col-span-4 ${mute}`}>
            {intro}
          </p>
        )}
      </div>
    </header>
  )
}
