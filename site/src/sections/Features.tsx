import { features } from '../content'
import { GlassCard } from '../components/GlassCard'
import { MaskReveal } from '../components/MaskReveal'
import { SectionHeader } from '../components/SectionHeader'

export function Features() {
  return (
    <section id="inside" aria-labelledby="inside-title" className="on-paper relative bg-paper text-ink">
      <div className="blueprint-grid-paper absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
        <SectionHeader
          index="03"
          label={features.label}
          sheet={features.sheet}
          lines={features.headlineLines}
          tone="paper"
          headingId="inside-title"
        />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <MaskReveal
              image="concrete"
              cover="paper"
              sizes="(min-width: 1024px) 400px, 100vw"
              caption={features.photoCaption}
              className="aspect-[4/5] lg:sticky lg:top-28 lg:aspect-[3/4.4]"
            />
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {features.items.map((f, i) => (
              // an odd last card spans the full row
              <li key={f.code} className={i === features.items.length - 1 && features.items.length % 2 ? 'sm:col-span-2' : ''}>
                <GlassCard tone="paper" className="flex flex-col p-6 md:p-8">
                  <div className="flex items-start justify-between">
                    <span className="text-5xl font-semibold tracking-[-0.04em] text-ink/15">{f.code}</span>
                    <span aria-hidden className="mt-2 size-2 rounded-full bg-accent" />
                  </div>
                  <h3 className="mt-10 text-2xl font-semibold tracking-tight">{f.title}</h3>
                  <p className="mt-3 leading-relaxed text-mute-dark">{f.body}</p>
                  {f.highlights.length > 0 && (
                    <dl className="mt-5 space-y-3 border-t border-dashed border-ink/15 pt-5">
                      {f.highlights.map((h) => (
                        <div key={h.label}>
                          <dt className="label flex items-center gap-2 text-[0.65rem] text-accent-ink">
                            <span aria-hidden className="size-1.5 rounded-[1px] bg-accent" />
                            {h.label}
                          </dt>
                          <dd className="mt-1 text-[0.95rem] leading-snug text-ink/80">{h.text}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <div className="flex-1" />
                  <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tools">
                    {f.tags.map((t) => (
                      <li key={t} className="rounded-full border border-ink/12 px-2.5 py-1 font-mono text-[0.7rem] text-mute-dark">
                        {t}
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
