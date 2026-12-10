import { evaluation } from '../content'
import { GlassCard } from '../components/GlassCard'
import { SectionHeader } from '../components/SectionHeader'

export function Evaluation() {
  return (
    <section id="evaluation" aria-labelledby="evaluation-title" className="on-paper relative bg-paper text-ink">
      <div className="blueprint-grid-paper absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
        <SectionHeader
          index="05"
          label={evaluation.label}
          sheet={evaluation.sheet}
          lines={evaluation.headlineLines}
          intro={evaluation.intro}
          tone="paper"
          headingId="evaluation-title"
        />
        <p data-reveal className="label mb-6 inline-flex items-center gap-2 rounded-full border border-dashed border-ink/30 px-3 py-1.5 text-ink">
          <span aria-hidden className="size-1.5 rounded-full bg-accent" />
          {evaluation.badge}
        </p>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {evaluation.metrics.map((m, i) => (
            <li key={m.name}>
              <GlassCard tone="paper" className="flex flex-col p-6 sm:min-h-[17rem]">
                <span className="label text-[0.65rem] text-mute-dark">M-{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-4 text-xl leading-snug font-semibold tracking-tight">{m.name}</h3>
                <p className="mt-1 text-[0.95rem] text-mute-dark">{m.compare}</p>
                {m.target && (
                  <p className="label mt-4 inline-flex w-fit rounded-full border border-ink/20 px-2.5 py-1 text-[0.65rem] text-ink">
                    {evaluation.targetLabel}: {m.target}
                  </p>
                )}
                <div className="mt-8 flex items-end sm:mt-auto justify-between border-t border-dashed border-ink/20 pt-5">
                  {/* Deliberately empty: no number until a real eval run produces one */}
                  <span className="text-4xl font-semibold tracking-tight text-ink/25" aria-label="No result yet">
                    —
                  </span>
                  <span className="label text-[0.65rem] text-mute-dark">
                    {evaluation.pending} · {m.unit}
                  </span>
                </div>
              </GlassCard>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
