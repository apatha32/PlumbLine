import { useMemo, useState } from 'react'
import { data } from '../../lib/snapshots'
import { sections } from '../copy'
import { Section } from './Section'

const c = sections.issues
const { issues, projects } = data.real
const types = [...new Set(issues.map((i) => i.type))].sort()
const projectName = Object.fromEntries(projects.map((p) => [p.code, p.name.split(' – ')[0].replace(' State Park', '')]))

const field =
  'h-11 w-full min-w-0 rounded-xl border border-ink/20 bg-paper px-3 text-sm text-ink focus-visible:border-ink'

export function Issues() {
  const [type, setType] = useState('')
  const [project, setProject] = useState('')
  const [q, setQ] = useState('')
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return issues.filter(
      (i) =>
        (!type || i.type === type) &&
        (!project || i.project === project) &&
        (!needle || `${i.type} ${i.document} ${i.detail}`.toLowerCase().includes(needle)),
    )
  }, [type, project, q])

  return (
    <Section id="issues" copy={c} tone="paper">
      <div data-reveal className="grid gap-3 md:grid-cols-2 lg:flex lg:items-end">
        <label className="flex flex-col gap-1.5 md:col-span-2 lg:flex-1">
          <span className="label text-[0.65rem] text-mute-dark">{c.search}</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="05 73 16, header, addendum…" className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label text-[0.65rem] text-mute-dark">{c.type}</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className={field}>
            <option value="">{c.all}</option>
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label text-[0.65rem] text-mute-dark">{c.project}</span>
          <select value={project} onChange={(e) => setProject(e.target.value)} className={field}>
            <option value="">{c.all}</option>
            {projects.map((p) => (
              <option key={p.code} value={p.code}>
                {projectName[p.code]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className="mt-4 text-sm text-mute-dark">
        Showing {shown.length} of {issues.length} issues
      </p>

      <div data-reveal className="glass-paper mt-4 overflow-x-auto rounded-3xl">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">Data issues found in the real documents</caption>
          <thead>
            <tr className="border-b border-ink/15">
              {[c.type, c.project, c.document, c.page, c.detail].map((h) => (
                <th key={h} scope="col" className="label px-4 py-3 text-[0.65rem] font-medium text-mute-dark">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((i) => (
              <tr key={i.id} className="border-b border-ink/10 align-top last:border-0">
                <td className="px-4 py-3 font-medium">{i.type}</td>
                <td className="px-4 py-3 whitespace-nowrap text-mute-dark">{projectName[i.project] ?? i.project}</td>
                <td className="px-4 py-3 text-mute-dark">{i.document}</td>
                <td className="px-4 py-3 font-mono whitespace-nowrap tabular-nums">{i.page ?? '—'}</td>
                <td className="px-4 py-3">{i.detail}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-mute-dark">
                  {c.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Section>
  )
}
