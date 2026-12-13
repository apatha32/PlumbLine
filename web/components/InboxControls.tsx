'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { cx } from './ui'

/** Search, status filter and sort, kept in the URL so a view can be linked and reloaded. */
export function InboxControls() {
  const router = useRouter()
  const path = usePathname()
  const params = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [pending, start] = useTransition()
  const first = useRef(true)

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    start(() => router.replace(`${path}${next.size ? `?${next}` : ''}`, { scroll: false }))
  }

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const t = setTimeout(() => update({ q: q.trim() || null }), 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const field = 'h-10 rounded-xl border border-border-strong bg-surface px-3 text-sm'
  return (
    <div className={cx('mb-3 flex flex-wrap items-end gap-2', pending && 'opacity-70')}>
      <label className="flex min-w-48 flex-1 flex-col gap-1">
        <span className="label text-fg-mute">Search</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Words in the question or answer" className={field} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="label text-fg-mute">Status</span>
        <select value={params.get('status') ?? ''} onChange={(e) => update({ status: e.target.value || null })} className={field}>
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="closed">Answered / closed</option>
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="label text-fg-mute">Sort</span>
        <select
          value={`${params.get('sort') ?? 'number'}:${params.get('dir') ?? 'asc'}`}
          onChange={(e) => {
            const [sort, dir] = e.target.value.split(':')
            update({ sort: sort === 'number' ? null : sort, dir: dir === 'asc' ? null : dir })
          }}
          className={field}
        >
          <option value="number:asc">Number</option>
          <option value="page:asc">Source page</option>
          <option value="asked:desc">Newest asked</option>
          <option value="answered:desc">Newest answered</option>
        </select>
      </label>
    </div>
  )
}

/** j / k move between rows, Enter opens. */
export function RowKeys() {
  const router = useRouter()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select')) return
      if (e.key !== 'j' && e.key !== 'k') return
      const rows = [...document.querySelectorAll<HTMLAnchorElement>('[data-row-link]')]
      if (!rows.length) return
      const i = rows.indexOf(document.activeElement as HTMLAnchorElement)
      const next = e.key === 'j' ? Math.min(i + 1, rows.length - 1) : Math.max(i - 1, 0)
      rows[i === -1 ? 0 : next]?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [router])
  return null
}
