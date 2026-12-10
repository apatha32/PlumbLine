import { Bar, Legend, TableView } from '../../components/Charts'
import { evals, type Metric, type OcrRow } from '../../lib/snapshots'
import { sections } from '../copy'
import { Section } from './Section'

const c = sections.evals

function Comparison({ m, rows, chosen, adr }: { m: Metric; rows: OcrRow[]; chosen: string; adr: string }) {
  const sets = [...new Set(rows.map((r) => `${r.set}|${r.label}|${r.pages}`))]
  return (
    <>
      <Legend
        className="mt-5"
        items={[
          { label: 'Tesseract', color: 'accent' },
          { label: 'docTR', color: 'paper' },
        ]}
      />
      <p className="mt-4 text-sm font-medium">Word F1 (higher is better)</p>
      <div className="mt-3 space-y-5">
        {sets.map((key) => {
          const [, label, pages] = key.split('|')
          const pair = rows.filter((r) => `${r.set}|${r.label}|${r.pages}` === key)
          return (
            <div key={key}>
              <p className="mb-2 text-xs text-mute">
                {label} · {pages} pages
              </p>
              <div className="space-y-1.5">
                {(['Tesseract', 'docTR'] as const).map((engine, i) => {
                  const r = pair.find((p) => p.engine === engine)
                  if (!r) return null
                  return (
                    <Bar
                      key={engine}
                      value={r.word_f1}
                      max={1}
                      valueLabel={r.word_f1.toFixed(2)}
                      color={engine === 'Tesseract' ? 'accent' : 'paper'}
                      tip={`${engine}, ${label}: word F1 ${r.word_f1.toFixed(3)}, CER ${r.cer.toFixed(3)}`}
                      delay={i * 0.06}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <p className="mt-5 text-sm leading-relaxed text-mute">
        Chosen: <strong className="text-paper">{chosen}</strong> (
        <a href={`#adr-${adr}`} className="underline decoration-white/30 underline-offset-4 hover:decoration-accent">
          ADR-{adr}
        </a>
        ).
      </p>
      <TableView
        caption={m.name}
        columns={['Pages', 'Engine', 'Word F1', 'CER', 'IDs found', 's / page']}
        rows={rows.map((r) => [
          `${r.label} (${r.pages})`,
          r.engine,
          r.word_f1.toFixed(3),
          r.cer.toFixed(3),
          r.ids_found === null ? '—' : `${r.ids_found}/${r.ids_total}`,
          r.seconds_per_page.toFixed(1),
        ])}
      />
    </>
  )
}

export function Evals() {
  return (
    <Section id="evals" copy={c}>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {evals.metrics.map((m) => (
          <li
            key={m.id}
            data-reveal
            className={`glass flex flex-col rounded-3xl p-6 ${m.result ? 'md:col-span-2 lg:col-span-3 lg:row-span-1' : ''}`}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg leading-snug font-semibold tracking-tight">{m.name}</h3>
              <span className="label shrink-0 rounded-full border border-white/15 px-2 py-0.5 text-[0.6rem] text-mute">
                {m.milestone}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-mute">{m.compare}</p>
            {m.target && (
              <p className="mt-2 text-sm">
                <span className="text-mute">{c.target}: </span>
                {m.target}
              </p>
            )}
            {m.result ? (
              <Comparison m={m} rows={m.result.rows} chosen={m.result.chosen} adr={m.result.adr} />
            ) : (
              <p className="mt-auto pt-6">
                <span className="block rounded-xl border border-dashed border-white/20 px-4 py-3 text-sm">
                  <span className="font-semibold">{c.notYet}</span>
                  <span className="text-mute">
                    {' '}
                    · {c.arrives} {m.milestone}
                  </span>
                </span>
              </p>
            )}
            {m.results_href && (
              <a
                href={m.results_href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 text-sm text-mute underline decoration-white/25 underline-offset-4 hover:text-paper"
              >
                {c.results}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </Section>
  )
}
