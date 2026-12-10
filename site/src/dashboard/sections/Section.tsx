import type { ReactNode } from 'react'
import { SectionHeader } from '../../components/SectionHeader'

type Copy = { index: string; label: string; sheet: string; lines: readonly string[]; intro?: string }

/** A dashboard section in the launch page's language: drawing-strip header, ink or paper ground. */
export function Section({ id, copy, tone = 'dark', children }: { id: string; copy: Copy; tone?: 'dark' | 'paper'; children: ReactNode }) {
  const dark = tone === 'dark'
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={dark ? 'relative bg-ink' : 'on-paper relative bg-paper text-ink'}
    >
      <div className={`${dark ? 'blueprint-grid' : 'blueprint-grid-paper'} absolute inset-0`} aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
        <SectionHeader
          index={copy.index}
          label={copy.label}
          sheet={copy.sheet}
          lines={copy.lines}
          intro={copy.intro}
          tone={tone}
          headingId={`${id}-title`}
        />
        {children}
      </div>
    </section>
  )
}
