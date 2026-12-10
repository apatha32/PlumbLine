import { Bar, Meter, TableView, Tabs } from '../../components/Charts'
import { num, pct } from '../../lib/format'
import { data } from '../../lib/snapshots'
import { sections } from '../copy'
import { Section } from './Section'

const c = sections.split
const short = (name: string) => name.split(' – ')[0].replace(' State Park', '')

function Real() {
  const { projects, totals } = data.real
  const maxQ = Math.max(...projects.map((p) => p.questions))
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div data-reveal className="glass rounded-3xl p-6">
        <h3 className="text-lg font-semibold">Bidder questions answered in the addenda</h3>
        <p className="mt-1 text-sm text-mute">
          {num(totals.questions)} real questions, each with the agency’s published answer. These are the only real RFI-like
          records until the records requests come back.
        </p>
        <ul className="mt-6 space-y-4">
          {projects.map((p, i) => (
            <li key={p.code}>
              <p className="mb-1.5 text-sm">{short(p.name)}</p>
              <Bar value={p.questions} max={maxQ} valueLabel={num(p.questions)} tip={`${short(p.name)}: ${p.questions} questions`} delay={i * 0.08} />
            </li>
          ))}
        </ul>
        <TableView
          caption="Real bidder questions per project"
          columns={['Project', 'Questions']}
          rows={projects.map((p) => [short(p.name), p.questions])}
        />
      </div>
      <div data-reveal className="glass rounded-3xl p-6">
        <h3 className="text-lg font-semibold">References the questions make, resolved</h3>
        <p className="mt-1 text-sm text-mute">
          Spec sections and drawing sheets cited in the questions that the knowledge base can find:{' '}
          {num(totals.references_resolved)} of {num(totals.references)}.
        </p>
        <ul className="mt-6 space-y-4">
          {projects.map((p, i) => (
            <li key={p.code}>
              <p className="mb-1.5 text-sm">{short(p.name)}</p>
              {p.references.total ? (
                <Bar
                  value={p.references.resolved}
                  max={p.references.total}
                  valueLabel={pct(p.references.resolved, p.references.total)}
                  tip={`${p.references.resolved} of ${p.references.total} references resolved`}
                  delay={i * 0.08}
                />
              ) : (
                <p className="text-xs text-mute">No section or sheet references in its questions</p>
              )}
            </li>
          ))}
        </ul>
        <TableView
          caption="References resolved per project"
          columns={['Project', 'References', 'Resolved']}
          rows={projects.map((p) => [short(p.name), p.references.total, p.references.resolved])}
        />
      </div>
    </div>
  )
}

function Synthetic() {
  const s = data.synthetic
  const total = s.projects.reduce((a, p) => a + p.rfis, 0)
  return (
    <div>
      {/* Permanent: the synthetic tab never renders without this banner. */}
      <p role="note" className="flex items-start gap-3 rounded-2xl border border-dashed border-accent/70 bg-accent/6 px-5 py-4 text-base font-medium">
        <span aria-hidden className="mt-1 inline-block size-2 shrink-0 rounded-full bg-accent" />
        {c.banner}
      </p>
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <div data-reveal className="glass rounded-3xl p-6 lg:col-span-5">
          <h3 className="text-lg font-semibold">Round trip through the cleaner</h3>
          <p className="mt-1 text-sm leading-relaxed text-mute">
            {num(total)} generated RFIs ({s.generator_version}, seed {s.seed}) were damaged on purpose, then cleaned. The
            meters show how many fields came back exactly as generated.
          </p>
          <ul className="mt-6 space-y-5">
            {(
              [
                ['Opened date', 'opened_exact'],
                ['Closed date', 'closed_exact'],
                ['Trade', 'trade_exact'],
              ] as const
            ).map(([label, key]) => {
              const done = s.projects.reduce((a, p) => a + p[key], 0)
              return (
                <li key={key}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span>{label}</span>
                    <span className="tabular-nums">
                      {num(done)} / {num(total)}
                    </span>
                  </div>
                  <Meter done={done} target={total} label={`${label} recovered exactly, synthetic`} />
                </li>
              )
            })}
          </ul>
        </div>
        <div data-reveal className="glass overflow-x-auto rounded-3xl p-6 lg:col-span-7">
          <h3 className="text-lg font-semibold">Per synthetic project</h3>
          <table className="mt-4 w-full min-w-[34rem] text-left text-sm">
            <caption className="sr-only">Synthetic RFI logs, cleaning round trip per project</caption>
            <thead>
              <tr className="border-b border-white/10 text-mute">
                {['Twin of', 'RFIs', 'Open', 'Rows in', 'Dupes removed', 'Dates repaired', 'Trades filled'].map((h) => (
                  <th key={h} scope="col" className="py-2 pr-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.projects.map((p) => (
                <tr key={p.twin_of} className="border-b border-white/10 last:border-0">
                  <td className="py-2 pr-3">{short(p.name)}</td>
                  {[p.rfis, p.open_at_export, p.raw_rows, p.duplicates_removed, p.dates_repaired, p.trades_filled_from_section].map((v, j) => (
                    <td key={j} className="py-2 pr-3 tabular-nums">
                      {num(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export function RealSynthetic() {
  return (
    <Section id="real-vs-synthetic" copy={c}>
      <Tabs
        label="Data kind"
        tabs={[
          { id: 'real', label: c.realTab, panel: <Real /> },
          { id: 'synthetic', label: c.synthTab, panel: <Synthetic /> },
        ]}
      />
    </Section>
  )
}
