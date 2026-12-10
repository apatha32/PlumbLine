/** Drafting linework used as structure: dimension lines, section markers, sheet tags. */

export function DimensionLine({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div aria-hidden className={`label flex items-center gap-3 text-[0.65rem] ${className}`}>
      <svg viewBox="0 0 12 12" className="size-3 shrink-0" fill="none" stroke="currentColor">
        <path d="M6 0v12M2 10l8-8" />
      </svg>
      <span className="h-px flex-1 bg-current opacity-40" />
      <span>{label}</span>
      <span className="h-px flex-1 bg-current opacity-40" />
      <svg viewBox="0 0 12 12" className="size-3 shrink-0" fill="none" stroke="currentColor">
        <path d="M6 0v12M2 10l8-8" />
      </svg>
    </div>
  )
}

export function SectionMarker({ num, sheet, className = '' }: { num: string; sheet: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 64" className={className} fill="none" stroke="currentColor" strokeWidth="1">
      <circle cx="32" cy="32" r="22" />
      <path d="M10 32h44" />
      <path d="M54 32h60" strokeDasharray="4 4" />
      <path d="M32 2v8" />
      <text x="32" y="26" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="currentColor" stroke="none">
        {num}
      </text>
      <text x="32" y="45" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="currentColor" stroke="none">
        {sheet}
      </text>
    </svg>
  )
}

/** Registration ticks at the four corners of a positioned parent. */
export function CornerTicks({ className = '' }: { className?: string }) {
  const tick = 'absolute size-4 border-current'
  return (
    <span aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
      <span className={`${tick} top-0 left-0 border-t border-l`} />
      <span className={`${tick} top-0 right-0 border-t border-r`} />
      <span className={`${tick} bottom-0 left-0 border-b border-l`} />
      <span className={`${tick} right-0 bottom-0 border-r border-b`} />
    </span>
  )
}
