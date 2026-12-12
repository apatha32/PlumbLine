'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { Kbd, SyntheticBadge, cx } from './ui'
import { projectFromPath } from './SidebarNav'

type Hit = {
  kind: 'section' | 'sheet' | 'rfi'
  id: string
  project_id: string
  label: string
  title: string | null
  snippet: string | null
  document_id: string | null
  page_no: number | null
  is_synthetic: boolean
}

const KIND = { section: 'Spec section', sheet: 'Sheet', rfi: 'Question' }

function hrefFor(hit: Hit, q: string) {
  if (hit.kind === 'rfi') return `/p/${hit.project_id}/rfis/${hit.id}`
  const params = new URLSearchParams({ q })
  return `/p/${hit.project_id}/viewer/${hit.document_id}/${hit.page_no ?? 1}?${params}`
}

/** "<<term>>" markers from ts_headline → <mark>. Text only: nothing is injected as HTML. */
function Snippet({ text }: { text: string }) {
  return (
    <>
      {text.split(/(<<[^>]*>>)/).map((part, i) =>
        part.startsWith('<<') ? (
          <mark key={i} className="rounded-sm bg-highlight px-0.5 text-fg">
            {part.slice(2, -2)}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}

/**
 * Cmd+K search over sections, sheets and questions in the current project (or all projects from the
 * home page). Full-text search today; hybrid retrieval replaces the ranking at M2 behind the same API.
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [help, setHelp] = useState(false)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[]>([])
  const [active, setActive] = useState(0)
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [everywhere, setEverywhere] = useState(false)
  const router = useRouter()
  const path = usePathname()
  const project = projectFromPath(path)
  const input = useRef<HTMLInputElement>(null)
  const restore = useRef<HTMLElement | null>(null)
  const listId = useId()

  useEffect(() => {
    const show = () => {
      restore.current = document.activeElement as HTMLElement
      setOpen(true)
    }
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show()
      } else if (!typing && e.key === '/') {
        e.preventDefault()
        show()
      } else if (!typing && e.key === '?') {
        setHelp((h) => !h)
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('plumbline:search', show)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('plumbline:search', show)
    }
  }, [])

  useEffect(() => {
    if (open) input.current?.focus()
    else restore.current?.focus?.()
  }, [open])

  useEffect(() => {
    if (!open || !q.trim()) {
      setEverywhere(false)
      setHits([])
      setState('idle')
      return
    }
    const ctrl = new AbortController()
    const timer = setTimeout(async () => {
      setState('loading')
      try {
        const params = new URLSearchParams({ q })
        if (project && !everywhere) params.set('project', project)
        const res = await fetch(`/api/search?${params}`, { signal: ctrl.signal })
        if (!res.ok) throw new Error(String(res.status))
        const body = (await res.json()) as { hits: Hit[] }
        setHits(body.hits)
        setActive(0)
        setState('idle')
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setState('error')
      }
    }, 150)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [q, open, project, everywhere])

  const go = (hit: Hit) => {
    setOpen(false)
    router.push(hrefFor(hit, q))
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, hits.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && hits[active]) go(hits[active])
  }

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search">
          <button type="button" aria-label="Close search" tabIndex={-1} className="absolute inset-0 bg-ink/45" onClick={() => setOpen(false)} />
          <div className="glass enter relative w-full max-w-2xl overflow-hidden rounded-xl" onKeyDown={onKeyDown}>
            <div className="flex items-center gap-2 border-b border-border px-4">
              <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-fg-mute" aria-hidden>
                <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                ref={input}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setEverywhere(false)
                }}
                placeholder={project && !everywhere ? 'Search this project: "roof drain", 05 73 16, A2.01…' : 'Search all projects'}
                aria-label="Search"
                role="combobox"
                aria-expanded={hits.length > 0}
                aria-controls={listId}
                aria-activedescendant={hits[active] ? `${listId}-${active}` : undefined}
                className="h-12 w-full bg-transparent text-base outline-none placeholder:text-fg-mute"
              />
              <Kbd>Esc</Kbd>
            </div>
            <ul id={listId} role="listbox" aria-label="Results" className="max-h-[55vh] overflow-y-auto p-1.5">
              {hits.map((h, i) => (
                <li
                  key={`${h.kind}-${h.id}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(h)}
                  className={cx('cursor-pointer rounded-lg px-3 py-2', i === active && 'bg-surface-2')}
                >
                  <div className="flex items-center gap-2 text-xs text-fg-mute">
                    <span className="label">{KIND[h.kind]}</span>
                    <span className="font-mono text-fg">{h.label}</span>
                    {h.is_synthetic && <SyntheticBadge />}
                    {project && h.project_id !== project && <span>other project</span>}
                    {h.page_no && <span className="ml-auto">p. {h.page_no}</span>}
                  </div>
                  {h.title && <p className="mt-0.5 truncate text-sm font-medium">{h.title}</p>}
                  {h.snippet && (
                    <p className="mt-0.5 line-clamp-2 text-sm text-fg-mute">
                      <Snippet text={h.snippet} />
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border px-4 py-2 text-xs text-fg-mute" role="status">
              {state === 'loading' && 'Searching…'}
              {state === 'error' && 'Search failed. Try again.'}
              {state === 'idle' && q.trim() && hits.length === 0 && (project && !everywhere ? (
                <>
                  No matches in this project.
                  <button type="button" onClick={() => setEverywhere(true)} className="font-medium text-fg underline underline-offset-2">
                    Search all projects
                  </button>
                </>
              ) : (
                'No matches.'
              ))}
              {state === 'idle' && !q.trim() && 'Full-text search. Hybrid retrieval arrives in M2.'}
              {state === 'idle' && hits.length > 0 && `${hits.length} results`}
              <span className="ml-auto flex items-center gap-1.5">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> move <Kbd>↵</Kbd> open
              </span>
            </p>
          </div>
        </div>
      )}
      {help && <Shortcuts onClose={() => setHelp(false)} />}
    </>
  )
}

function Shortcuts({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  const rows: [string, string][] = [
    ['⌘K or /', 'Search'],
    ['g o', 'Overview'],
    ['g d', 'Documents'],
    ['g v', 'Specs & drawings'],
    ['g i', 'RFI inbox'],
    ['g s', 'Schedule'],
    ['g h', 'Model health'],
    ['j / k', 'Next / previous row in the inbox'],
    ['← / →', 'Previous / next page in the viewer'],
    ['?', 'This list'],
  ]
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-3" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
      <button type="button" aria-label="Close" tabIndex={-1} className="absolute inset-0 bg-ink/45" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className="glass enter relative w-full max-w-sm rounded-xl p-5 outline-none">
        <h2 className="font-semibold">Keyboard shortcuts</h2>
        <dl className="mt-3 space-y-1.5 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="text-fg-mute">{v}</dt>
              <dd>
                <Kbd>{k}</Kbd>
              </dd>
            </div>
          ))}
        </dl>
        <button type="button" onClick={onClose} className="mt-4 h-8 w-full rounded-md border border-border text-sm hover:border-border-strong">
          Close
        </button>
      </div>
    </div>
  )
}
