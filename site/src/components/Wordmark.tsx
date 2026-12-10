/** Plumb-bob mark + wordmark. The same mark is used for the favicon. */
export function Mark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="8" fill="#F2F0EB" />
      <path d="M16 5v12" stroke="#0B0B0C" strokeWidth="2" strokeLinecap="round" />
      <path d="M10.5 17h11L16 27z" fill="#FF6A13" />
    </svg>
  )
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 text-[1.05rem] font-semibold tracking-tight ${className}`}>
      <Mark />
      Plumbline
    </span>
  )
}
