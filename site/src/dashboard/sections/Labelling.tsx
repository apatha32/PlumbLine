import { Meter, TableView } from '../../components/Charts'
import { num } from '../../lib/format'
import { labels } from '../../lib/snapshots'
import { sections } from '../copy'
import { Section } from './Section'

const c = sections.labelling

export function Labelling() {
  const a = labels.agreement
  return (
    <Section id="labelling" copy={c} tone="paper">
      <div className="grid gap-4 lg:grid-cols-12">
        <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          {labels.targets.map((t) => (
            <li key={t.id} data-reveal className="glass-paper flex flex-col rounded-3xl p-6">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold tracking-tight">{t.name}</h3>
                <span className="label shrink-0 rounded-full border border-ink/20 px-2 py-0.5 text-[0.6rem] text-mute-dark">
                  {t.milestone}
                </span>
              </div>
              <p className="mt-4 text-4xl font-semibold tabular-nums">
                {num(t.done)}
                <span className="text-lg font-medium text-mute-dark"> / {num(t.target)}</span>
              </p>
              <p className="mb-3 text-sm text-mute-dark">{t.unit}</p>
              <Meter done={t.done} target={t.target} tone="paper" label={`${t.name}: ${t.done} of ${t.target} ${t.unit}`} />
              <p className="mt-4 text-sm leading-relaxed text-mute-dark">{t.note}</p>
            </li>
          ))}
        </ul>
        <div data-reveal className="flex flex-col rounded-3xl bg-ink p-6 text-paper lg:col-span-4">
          <p className="label text-[0.65rem] text-mute">{c.agreement}</p>
          {a && a.division_kappa !== null ? (
            <>
              <p className="mt-4 text-6xl font-semibold tabular-nums">{a.division_kappa.toFixed(2)}</p>
              <p className="mt-2 text-sm text-mute">
                on {num(a.division_items)} of {num(a.items)} items · {num(a.disagreements)} disagreements
              </p>
            </>
          ) : (
            <p className="mt-4 text-3xl leading-tight font-semibold">{c.pending}</p>
          )}
          <p className="mt-auto pt-8 text-sm leading-relaxed text-mute">
            {labels.prelabels_sealed ? c.sealed : 'Pre-labels not sealed yet.'}
          </p>
        </div>
      </div>
      <TableView
        tone="paper"
        caption="Labelling progress toward each target"
        columns={['Set', 'Done', 'Target', 'Milestone']}
        rows={labels.targets.map((t) => [t.name, t.done, t.target, t.milestone])}
      />
    </Section>
  )
}
