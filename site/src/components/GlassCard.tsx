import type { ReactNode } from 'react'
import { useTilt } from '../lib/hooks'

type Props = {
  children: ReactNode
  className?: string
  tone?: 'dark' | 'paper'
}

/** Glass panel with gentle tilt and a pointer-following specular highlight. */
export function GlassCard({ children, className = '', tone = 'dark' }: Props) {
  const ref = useTilt<HTMLDivElement>(3.5)
  const glass = tone === 'dark' ? 'glass' : 'glass-paper'
  return (
    <div ref={ref} data-reveal className={`${glass} glass-spec h-full rounded-3xl ${className}`}>
      {children}
    </div>
  )
}
