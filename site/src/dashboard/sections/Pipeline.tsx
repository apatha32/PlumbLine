import { Bar, Count, Legend, SegmentedBar, TableView } from '../../components/Charts'
import { docKind, num, pct, plural } from '../../lib/format'
import { data } from '../../lib/snapshots'
import { sections } from '../copy'
import { Section } from './Section'

const c = sections.pipeline
const r = sections.redaction
const { projects, totals, redaction_audit: audit } = data.real

const legend = [
  { label: c.legend.text, color: 'paper' as const },
  { label: c.legend.ocr, color: 'accent' as const },
  { label: c.legend.blank, color: 'mute' as const },
]

const short = (name: string) => name.split(' – ')[0].replace(' State Park', '')

export function Pipeline() {
  return (
    <Section id="pipeline" copy={c}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="label text-[0.65rem] text-mute">
          {c.real} · {data.source.publisher}
        </p>
        <Legend items={legend} />
      </div>

      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {projects.map((p) => {
          const docs = Object.entries(p.documents)
            .map(([k, n]) => plural(n, docKind[k] ?? k))
            .join(' · ')
          return (
            <li key={p.code} data-reveal className="glass flex flex-col rounded-3xl p-6">
              <p className="label text-[0.65rem] text-mute">{p.code}</p>
              <h3 className="mt-1 text-xl font-semibold tracking-tight">{short(p.name)}</h3>
              <p className="mt-1 text-sm text-mute">{p.name.split(' – ')[1]}</p>

              <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-dashed border-white/15 py-4">
                <div>
                  <dt className="text-xs text-mute">Files</dt>
                  <dd className="text-2xl font-semibold tabular-nums">
                    <Count value={p.files} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-mute">Pages</dt>
                  <dd className="text-2xl font-semibold tabular-nums">
                    <Count value={p.pages} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-mute">Spec sections</dt>
                  <dd className="text-2xl font-semibold tabular-nums">
                    <Count value={p.sections} />
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-mute">{docs}</p>

              <p className="mt-5 mb-2 text-sm font-medium">{c.pagesBy}</p>
              <SegmentedBar
                label={`${short(p.name)}, ${c.pagesBy.toLowerCase()}`}
                parts={[
                  { label: c.legend.text, value: p.methods.text_layer, color: 'paper' },
                  { label: c.legend.ocr, value: p.methods.ocr, color: 'accent' },
                  { label: c.legend.blank, value: p.methods.blank, color: 'mute' },
                ]}
              />

              <p className="mt-6 mb-2 text-sm font-medium">{c.coverage}</p>
              {p.contents.has_contents_page ? (
                <Bar
                  value={p.contents.found}
                  max={p.contents.entries}
                  valueLabel={pct(p.contents.found, p.contents.entries)}
                  tip={`${p.contents.found} of ${p.contents.entries} listed sections found in the book`}
                />
              ) : (
                <p className="rounded-lg border border-dashed border-white/20 px-3 py-2 text-sm text-mute">
                  {c.noContents}
                </p>
              )}
              <p className="mt-2 text-xs text-mute">
                {p.contents.has_contents_page
                  ? `${p.contents.found} of ${p.contents.entries} sections listed on the contents page were found`
                  : 'Sections come from page headers only'}
              </p>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 text-sm text-mute">{c.coverageHelp}</p>

      <TableView
        caption="Pages, text source and contents coverage per project"
        columns={['Project', 'Files', 'Pages', 'Text layer', 'OCR', 'Blank', 'Sections', 'Contents coverage']}
        rows={projects.map((p) => [
          short(p.name),
          p.files,
          p.pages,
          p.methods.text_layer,
          p.methods.ocr,
          p.methods.blank,
          p.sections,
          p.contents.has_contents_page ? `${p.contents.found}/${p.contents.entries} (${pct(p.contents.found, p.contents.entries)})` : 'no contents page',
        ])}
      />

      <div className="mt-12 grid gap-4 lg:grid-cols-12">
        <div data-reveal className="glass rounded-3xl p-6 lg:col-span-4">
          <p className="label text-[0.65rem] text-mute">Totals</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
            {(
              [
                ['Files', totals.files],
                ['Pages', totals.pages],
                ['Spec sections', totals.sections],
                ['Bidder questions', totals.questions],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-mute">{k}</dt>
                <dd className="text-3xl font-semibold tabular-nums">
                  <Count value={v} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div data-reveal className="glass rounded-3xl p-6 lg:col-span-3">
          <p className="label text-[0.65rem] text-mute">{r.title}</p>
          <p className="mt-4 text-5xl font-semibold tabular-nums">
            <Count value={totals.pii_redactions} />
          </p>
          <p className="mt-3 text-sm leading-relaxed text-mute">{r.body}</p>
        </div>
        <div data-reveal className="relative overflow-hidden rounded-3xl border border-accent/50 bg-accent/6 p-6 lg:col-span-5">
          <p className="label text-[0.65rem] text-accent">{r.fixTitle}</p>
          <p className="mt-4 text-lg leading-snug">
            The first phone filter matched <strong className="tabular-nums">{num(audit.old_pattern_matches)}</strong> strings.{' '}
            <strong className="tabular-nums">{num(audit.dropped)}</strong> of them were not phone numbers, and the
            tightened pattern no longer removes them.
          </p>
          <ul className="mt-4 space-y-1.5 text-sm text-mute">
            {Object.entries(audit.dropped_by_kind)
              .sort((a, b) => b[1] - a[1])
              .map(([k, n]) => (
                <li key={k} className="flex justify-between gap-4 border-b border-white/10 pb-1.5 last:border-0">
                  <span>{k}</span>
                  <span className="tabular-nums text-paper">{num(n)}</span>
                </li>
              ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-mute">
            {audit.review} Scope: {audit.scope}.
          </p>
        </div>
      </div>
    </Section>
  )
}
