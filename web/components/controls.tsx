'use client'

import { useTransition } from 'react'
import { setScope } from '@/app/actions'
import type { Scope } from '@/lib/viewer'
import { useNav } from './NavState'
import { Kbd, cx } from './ui'

export function MenuButton() {
  const { setOpen } = useNav()
  return (
    <button
      type="button"
      aria-label="Open navigation"
      onClick={() => setOpen(true)}
      className="grid size-9 place-items-center rounded-full border border-border-strong lg:hidden"
    >
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
        <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  )
}

export function SearchButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event('plumbline:search'))}
      className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border border-border-strong bg-bg/40 px-3.5 text-left text-sm text-fg-mute transition-colors duration-150 hover:text-fg sm:max-w-sm"
    >
      <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden>
        <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className="truncate">Search sections, sheets, questions</span>
      <span className="ml-auto hidden sm:inline">
        <Kbd>⌘K</Kbd>
      </span>
    </button>
  )
}

export function ThemeToggle() {
  const toggle = () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'
    document.documentElement.setAttribute('data-theme', next)
    document.cookie = `theme=${next}; path=/; max-age=31536000; SameSite=Lax`
  }
  return (
    <button type="button" onClick={toggle} aria-label="Switch light or dark theme" className="grid size-9 place-items-center rounded-full border border-border-strong transition-colors duration-150 hover:bg-surface-2">
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
        <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" />
      </svg>
    </button>
  )
}

const SCOPES: { value: Scope; label: string }[] = [
  { value: 'real', label: 'Real' },
  { value: 'synthetic', label: 'Synthetic' },
  { value: 'all', label: 'All' },
]

/** The global data filter. Members choose; the public demo is fixed to real data. */
export function ScopeSwitch({ scope, member }: { scope: Scope; member: boolean }) {
  const [pending, start] = useTransition()
  return (
    <div
      role="group"
      aria-label="Data shown"
      title={member ? undefined : 'Sign in as a member to include synthetic data'}
      className={cx('hidden h-9 items-center rounded-full border border-border-strong p-1 sm:flex', pending && 'opacity-60')}
    >
      {SCOPES.map((s) => (
        <button
          key={s.value}
          type="button"
          aria-pressed={scope === s.value}
          disabled={!member && s.value !== 'real'}
          onClick={() => start(() => setScope(s.value))}
          className={cx(
            'h-full rounded-full px-2.5 text-xs transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40',
            scope === s.value ? 'bg-fg text-bg' : 'text-fg-mute hover:text-fg',
          )}
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}
