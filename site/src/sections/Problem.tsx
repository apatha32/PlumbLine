import { problem } from '../content'
import { GlassCard } from '../components/GlassCard'
import { MaskReveal } from '../components/MaskReveal'
import { SectionHeader } from '../components/SectionHeader'

export function Problem() {
  return (
    <section id="problem" aria-labelledby="problem-title" className="on-paper relative bg-paper text-ink">
      <div className="blueprint-grid-paper absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
        <SectionHeader
          index="01"
          label={problem.label}
          sheet={problem.sheet}
          lines={problem.headlineLines}
          intro={problem.intro}
          tone="paper"
          headingId="problem-title"
        />

        <div className="relative">
          <MaskReveal
            image="blueprints"
            cover="paper"
            sizes="(min-width: 1280px) 1216px, 100vw"
            caption={problem.photoCaption}
            className="aspect-[4/5] sm:aspect-[16/9] lg:aspect-[21/9]"
          />
          {/* Cards overlap the photo so the glass blur reads */}
          <ul className="relative z-10 -mt-24 grid gap-4 px-3 sm:-mt-32 md:grid-cols-3 md:px-6 lg:-mt-40">
            {problem.cards.map((c) => (
              <li key={c.tag}>
                <GlassCard tone="paper" className="p-6 md:p-7">
                  <span className="label text-accent-ink">{c.tag}</span>
                  <h3 className="mt-6 text-2xl font-semibold tracking-tight">{c.title}</h3>
                  <p className="mt-3 leading-relaxed text-mute-dark">{c.body}</p>
                </GlassCard>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
