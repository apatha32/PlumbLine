import Link from 'next/link'
import type { ReactNode } from 'react'
import { isLive } from '@/lib/features'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
export { cx }

/** Every synthetic row and record carries this. Dashed outline + the word, never colour alone. */
export function SyntheticBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={cx(
        'label inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-accent-fg px-1.5 py-px text-[0.625rem] text-accent-fg',
        className,
      )}
      title="Synthetic data: generated to exercise the pipeline, not real-world records"
    >
      Synthetic
    </span>
  )
}

export function Badge({ children, tone = 'mute', className = '' }: { children: ReactNode; tone?: 'mute' | 'ok' | 'warn'; className?: string }) {
  const tones = {
    mute: 'border-border-strong text-fg-mute',
    ok: 'border-border-strong text-fg',
    warn: 'border-accent-fg text-accent-fg',
  }
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-px text-xs', tones[tone], className)}>
      {children}
    </span>
  )
}

/** A milestone tag: "M3". Live milestones get a check. */
export function MilestoneTag({ milestone }: { milestone: string }) {
  const live = isLive(milestone)
  return (
    <span className={cx('label rounded px-1 py-px text-[0.625rem]', live ? 'bg-fg text-bg' : 'border border-border-strong text-fg-mute')}>
      {live && <span aria-hidden>✓ </span>}
      {milestone}
    </span>
  )
}

/** The designed empty state for anything a later milestone delivers. Never a placeholder number. */
export function Arrives({ what, milestone, children, compact = false }: { what: string; milestone: string; children?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx('rounded-lg border border-dashed border-border-strong', compact ? 'px-3 py-2' : 'px-4 py-5')}>
      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
        {what} arrives in {milestone} <MilestoneTag milestone={milestone} />
      </p>
      {children && <div className="mt-1.5 text-sm leading-relaxed text-fg-mute">{children}</div>}
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border-strong px-4 py-8 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mx-auto mt-1.5 max-w-prose text-sm text-fg-mute">{children}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={cx('skeleton', className)} />
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-border-strong bg-surface px-1.5 py-px font-mono text-[0.6875rem] text-fg-mute">
      {children}
    </kbd>
  )
}

export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: ReactNode; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="label mb-1.5 flex flex-wrap items-center gap-2 text-fg-mute">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-tight md:text-[1.75rem]">{title}</h1>
        {children && <div className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fg-mute">{children}</div>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={cx('rounded-xl border border-border bg-surface', className)}>{children}</section>
}

export function CardHeader({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
      <h2 className="text-sm font-semibold">{title}</h2>
      {action}
    </div>
  )
}

export function TextLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cx('underline decoration-border-strong underline-offset-4 hover:decoration-accent', className)}>
      {children}
    </Link>
  )
}

/** Plumb-bob mark, the same drawing as the launch page's. */
export function Mark({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="8" fill="#F2F0EB" />
      <path d="M16 5v12" stroke="#0B0B0C" strokeWidth="2" strokeLinecap="round" />
      <path d="M10.5 17h11L16 27z" fill="#FF6A13" />
    </svg>
  )
}
