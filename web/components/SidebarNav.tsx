'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { useNav } from './NavState'
import { Kbd, Mark, SyntheticBadge, cx } from './ui'

type P = { id: string; name: string; synthetic: boolean }

export const projectFromPath = (path: string) => path.match(/^\/p\/([0-9a-f-]{36})/)?.[1] ?? null
const code = (name: string) => name.match(/\b([A-Z]{2}-C\d+)\b/)?.[1] ?? 'Demo'
const title = (name: string) => name.replace(/^SYNTHETIC twin of /, '').replace(/^[A-Z]{2}-C\d+\s+/, '').split(' – ')[0]

const NAV = [
  { href: '', label: 'Overview', key: 'o' },
  { href: '/documents', label: 'Documents', key: 'd' },
  { href: '/viewer', label: 'Specs & drawings', key: 'v' },
  { href: '/rfis', label: 'RFI inbox', key: 'i' },
  { href: '/schedule', label: 'Schedule', key: 's' },
]

export function SidebarNav({ projects, member }: { projects: P[]; member: boolean }) {
  const path = usePathname()
  const router = useRouter()
  const current = projectFromPath(path) ?? projects[0]?.id ?? null
  const { open, setOpen } = useNav() // mobile drawer
  useEffect(() => setOpen(false), [path, setOpen])

  // g then a letter: go to a section of the current project (h: model health).
  useEffect(() => {
    let armed = 0
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input, textarea, select, [contenteditable]')) return
      if (e.key === 'g') {
        armed = Date.now()
        return
      }
      if (Date.now() - armed > 1200) return
      armed = 0
      if (e.key === 'h') return router.push('/health')
      const item = NAV.find((n) => n.key === e.key)
      if (item && current) router.push(`/p/${current}${item.href}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current, router])

  const nav = (
    <nav aria-label="Main" className="flex h-full flex-col gap-5 px-3 py-4">
      <Link href="/" className="flex items-center gap-2.5 rounded-md px-2 pt-1 text-base font-semibold tracking-tight">
        <Mark className="size-7" /> Plumbline
        <span className="label ml-auto rounded-full border border-dashed border-accent-fg px-1.5 text-[0.5625rem] text-accent-fg">Beta</span>
      </Link>
      <ProjectSwitcher projects={projects} current={current} member={member} />
      {current && (
        <ul className="space-y-0.5">
          {NAV.map((item) => {
            const href = `/p/${current}${item.href}`
            const active = item.href ? path.startsWith(href) : path === href
            return (
              <li key={item.label}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'relative flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition-colors duration-150',
                    active
                      ? 'bg-surface-2 font-medium text-fg before:absolute before:inset-y-1.5 before:-left-3 before:w-0.5 before:rounded-full before:bg-accent'
                      : 'text-fg-mute hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  {item.label}
                  <span className="hidden font-mono text-[0.625rem] text-fg-mute lg:inline" aria-hidden>
                    g {item.key}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <ul className="space-y-0.5 border-t border-border pt-4">
        <li>
          <Link
            href="/health"
            aria-current={path === '/health' ? 'page' : undefined}
            className={cx(
              'relative flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition-colors duration-150',
              path === '/health'
                ? 'bg-surface-2 font-medium before:absolute before:inset-y-1.5 before:-left-3 before:w-0.5 before:rounded-full before:bg-accent'
                : 'text-fg-mute hover:bg-surface-2 hover:text-fg',
            )}
          >
            Model health
            <span className="hidden font-mono text-[0.625rem] lg:inline" aria-hidden>
              g h
            </span>
          </Link>
        </li>
      </ul>
      <p className="mt-auto px-2 text-xs leading-relaxed text-fg-mute">
        Press <Kbd>⌘K</Kbd> to search, <Kbd>?</Kbd> for shortcuts.
      </p>
    </nav>
  )

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto border-r border-border bg-surface/80 lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" aria-label="Close navigation" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="glass panel-in absolute inset-y-0 left-0 w-72 overflow-y-auto">{nav}</div>
        </div>
      )}
    </>
  )
}

function ProjectSwitcher({ projects, current, member }: { projects: P[]; current: string | null; member: boolean }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  const active = projects.find((p) => p.id === current)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  if (!projects.length) return <p className="px-2 text-sm text-fg-mute">No projects in this data scope.</p>
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="sheet w-full rounded-xl px-3 py-2.5 text-left transition-shadow duration-150 hover:shadow-[inset_0_0_0_1px_var(--border-strong)]"
      >
        <span className="label flex items-center gap-1.5 text-fg-mute">
          Project {active?.synthetic && <SyntheticBadge />}
        </span>
        <span className="mt-0.5 flex items-center justify-between gap-2 text-sm font-medium">
          <span className="truncate">{active ? title(active.name) : 'Choose a project'}</span>
          <span aria-hidden className="text-fg-mute">↕</span>
        </span>
      </button>
      {open && (
        <ul id={id} className="glass enter absolute inset-x-0 top-full z-30 mt-1.5 max-h-80 overflow-y-auto rounded-xl p-1.5">
          {projects.map((p) => (
            <li key={p.id}>
              <Link
                href={`/p/${p.id}`}
                onClick={() => setOpen(false)}
                aria-current={p.id === current ? 'true' : undefined}
                className={cx('block rounded-md px-2 py-1.5 text-sm hover:bg-surface-2', p.id === current && 'bg-surface-2')}
              >
                <span className="flex items-center gap-1.5 font-mono text-[0.6875rem] text-fg-mute">
                  {code(p.name)} {p.synthetic && <SyntheticBadge />}
                </span>
                <span className="block truncate">{title(p.name)}</span>
              </Link>
            </li>
          ))}
          {!member && (
            <li className="px-2 py-1.5 text-xs text-fg-mute">The public demo shows real projects only.</li>
          )}
        </ul>
      )}
    </div>
  )
}
