import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ScrollTrigger } from '../../lib/motion'
import { loadAdrs, REPO_URL, type Adr, type Block } from '../../lib/snapshots'
import { sections } from '../copy'
import { Section } from './Section'

const c = sections.decisions
type Loaded = Awaited<ReturnType<typeof loadAdrs>>

/** Inline markdown as DECISIONS.md uses it: **bold**, `code` and [links](...). Nothing else. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const k = m.index
    if (m[1] !== undefined) out.push(<strong key={k}>{m[1]}</strong>)
    else if (m[2] !== undefined)
      out.push(
        <code key={k} className="rounded bg-white/[0.07] px-1 py-0.5 font-mono text-[0.85em]">
          {m[2]}
        </code>,
      )
    else {
      const href = m[4]
      const local = href.startsWith('#')
      const url = local || /^https?:/.test(href) ? href : `${REPO_URL}/blob/main/${href.replace(/^\.\//, '')}`
      out.push(
        <a
          key={k}
          href={url}
          {...(local ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
          className="underline decoration-accent/50 underline-offset-4 hover:decoration-accent"
        >
          {m[3]}
        </a>,
      )
    }
    last = re.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === 'p') return <p key={i} className="mt-3 leading-relaxed text-paper/85">{inline(b.text)}</p>
        if (b.type === 'list')
          return (
            <ul key={i} className="mt-3 space-y-1.5 text-paper/85">
              {b.items.map((it, j) => (
                <li key={j} className="flex gap-2 leading-relaxed" style={{ paddingLeft: `${it.level * 1.25}rem` }}>
                  <span aria-hidden className="text-accent">–</span>
                  <span>{inline(it.text)}</span>
                </li>
              ))}
            </ul>
          )
        return (
          <div key={i} className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr className="border-b border-white/15">
                  {b.header.map((h, j) => (
                    <th key={j} scope="col" className="py-2 pr-4 align-bottom font-medium text-mute">
                      {inline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, j) => (
                  <tr key={j} className="border-b border-white/10 align-top last:border-0">
                    {r.map((cell, k) => (
                      <td key={k} className="py-2 pr-4 leading-relaxed text-paper/85">
                        {inline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}
    </>
  )
}

const chipCls = (on: boolean) =>
  `rounded-full border px-3 py-1.5 text-xs transition-colors ${
    on ? 'border-paper bg-paper text-ink' : 'border-white/15 text-mute hover:border-white/40 hover:text-paper'
  }`

function Chips({ label, values, value, onChange }: { label: string; values: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="label mr-1 text-[0.65rem] text-mute">{label}</span>
      {['', ...values].map((v) => (
        <button key={v || 'all'} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={chipCls(value === v)}>
          {v || c.all}
        </button>
      ))}
    </div>
  )
}

const statusWord = (s: string) => s.split(/[\s(]/)[0]

function AdrCard({ adr }: { adr: Adr }) {
  return (
    <details id={`adr-${adr.number}`} className="glass group/adr scroll-mt-28 rounded-3xl">
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-4 gap-y-1 p-5 md:p-6">
        <span className="font-mono text-sm text-accent">ADR-{adr.number}</span>
        <span className="flex-1 text-lg font-semibold tracking-tight">{adr.title}</span>
        <span className="text-xs text-mute">
          {adr.area} · {statusWord(adr.status)}
          {adr.date ? ` · ${adr.date}` : ''}
        </span>
        <span aria-hidden className="text-mute transition-transform group-open/adr:rotate-90">›</span>
      </summary>
      <div className="border-t border-white/10 px-5 pb-6 md:px-6">
        {adr.status_line && <p className="mt-4 text-sm text-mute">{inline(adr.status_line)}</p>}
        {adr.sections.map((s) => (
          <section key={s.heading} className="mt-6">
            <h4 className="label text-[0.7rem] text-mute">{s.heading}</h4>
            <Blocks blocks={s.blocks} />
          </section>
        ))}
      </div>
    </details>
  )
}

export function Decisions() {
  const [doc, setDoc] = useState<Loaded | null>(null)
  const [q, setQ] = useState('')
  const [area, setArea] = useState('')
  const [st, setSt] = useState('')

  useEffect(() => {
    let live = true
    loadAdrs().then((d) => {
      if (!live) return
      setDoc(d)
      // The explorer makes the page much taller: re-measure every scroll trigger below it.
      requestAnimationFrame(() => ScrollTrigger.refresh())
      // A deep link such as #adr-015 opens that record once the explorer has loaded.
      const el = location.hash.startsWith('#adr-') ? document.getElementById(location.hash.slice(1)) : null
      if (el instanceof HTMLDetailsElement) {
        el.open = true
        el.scrollIntoView()
      }
    })
    const onHash = () => {
      const el = location.hash.startsWith('#adr-') ? document.getElementById(location.hash.slice(1)) : null
      if (el instanceof HTMLDetailsElement) el.open = true
    }
    addEventListener('hashchange', onHash)
    return () => {
      live = false
      removeEventListener('hashchange', onHash)
    }
  }, [])

  const adrs = useMemo(() => doc?.adrs ?? [], [doc])
  const areas = useMemo(() => [...new Set(adrs.map((a) => a.area))].sort(), [adrs])
  const statuses = useMemo(() => [...new Set(adrs.map((a) => statusWord(a.status)))].sort(), [adrs])
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return adrs.filter(
      (a) =>
        (!area || a.area === area) &&
        (!st || statusWord(a.status) === st) &&
        (!needle || JSON.stringify(a).toLowerCase().includes(needle)),
    )
  }, [adrs, q, area, st])

  return (
    <Section id="decisions" copy={c}>
      {!doc ? (
        <p role="status" className="text-mute">
          {c.loading}
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 md:max-w-md">
              <span className="label text-[0.65rem] text-mute">{c.search}</span>
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="embeddings, OCR, conformal…"
                className="h-11 rounded-xl border border-white/15 bg-ink-2 px-3 text-sm text-paper placeholder:text-mute/70"
              />
            </label>
            <Chips label={c.area} values={areas} value={area} onChange={setArea} />
            <Chips label={c.status} values={statuses} value={st} onChange={setSt} />
          </div>
          <p role="status" className="mt-4 text-sm text-mute">
            Showing {shown.length} of {adrs.length} decisions
          </p>

          <div className="glass mt-4 overflow-x-auto rounded-3xl">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <caption className="sr-only">Index of architecture decision records</caption>
              <thead>
                <tr className="border-b border-white/10">
                  {['ADR', 'Decision', 'Area', 'Status'].map((h) => (
                    <th key={h} scope="col" className="label px-4 py-3 text-[0.65rem] font-medium text-mute">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((a) => (
                  <tr key={a.number} className="border-b border-white/[0.06] last:border-0">
                    <td className="px-4 py-2 font-mono text-accent">
                      <a href={`#adr-${a.number}`} className="hover:underline">
                        {a.number}
                      </a>
                    </td>
                    <td className="px-4 py-2">{a.title}</td>
                    <td className="px-4 py-2 text-mute">{a.area}</td>
                    <td className="px-4 py-2 text-mute">{statusWord(a.status)}</td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-mute">
                      {c.empty}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-8 space-y-3">
            {shown.map((a) => (
              <AdrCard key={a.number} adr={a} />
            ))}
          </div>
          <p className="mt-6 text-sm text-mute">
            <a href={doc.source_href} target="_blank" rel="noopener noreferrer" className="underline decoration-white/25 underline-offset-4 hover:text-paper">
              {c.source}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </>
      )}
    </Section>
  )
}
