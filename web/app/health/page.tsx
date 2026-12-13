import Link from 'next/link'
import { Suspense } from 'react'
import { Arrives, Card, CardHeader, MilestoneTag, PageHeader, Skeleton } from '@/components/ui'
import { spendByMonth } from '@/lib/data'
import { LLM_BUDGET_USD } from '@/lib/env'
import { usd } from '@/lib/format'
import { getViewer } from '@/lib/viewer'
// The evaluation snapshot the Build Dashboard reads (written by `plumbline.report export`, checked in CI).
import evals from '../../../site/public/data/evals.json'

export const metadata = { title: 'Model health' }

type Row = { label: string; pages: number; engine: string; cer: number; word_f1: number }

export default function HealthPage() {
  const ocr = evals.metrics.find((m) => m.id === 'ocr')
  const rows = ((ocr?.result as { rows?: Row[] } | null)?.rows ?? []) as Row[]
  const chosen = (ocr?.result as { chosen?: string } | null)?.chosen
  return (
    <>
      <PageHeader index="06" eyebrow="Model health" sheet="M-601" title="Models, metrics and spend.">
        What is deployed, how it measures against its baseline, and what it costs. Every metric is named before it is
        measured; until a run produces a number, it says so.
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Deployed models" />
          <div className="space-y-3 px-4 py-3 text-sm">
            <p>
              <span className="font-medium">OCR:</span> Tesseract 5 (chosen over docTR on the M1 evaluation; it runs in the
              ingestion pipeline, not in this app).
            </p>
            <Arrives what="The first prediction model (trade routing)" milestone="M3" compact />
          </div>
        </Card>
        <Suspense fallback={<Skeleton className="h-48" />}>
          <Spend />
        </Suspense>
      </div>

      <h2 className="mt-8 mb-3 text-sm font-semibold">Metrics</h2>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {evals.metrics.map((m) => (
          <li key={m.id} className="enter sheet rounded-2xl p-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold leading-snug">{m.name}</h3>
              <MilestoneTag milestone={m.milestone} />
            </div>
            <p className="mt-1 text-xs leading-relaxed text-fg-mute">{m.compare}</p>
            {m.target && <p className="mt-1 text-xs">Target: {m.target}</p>}
            {m.id === 'ocr' && rows.length ? (
              <table className="mt-3 w-full text-xs">
                <caption className="sr-only">OCR evaluation</caption>
                <thead className="text-fg-mute">
                  <tr>
                    <th scope="col" className="py-1 text-left font-medium">Pages</th>
                    <th scope="col" className="py-1 text-left font-medium">Engine</th>
                    <th scope="col" className="py-1 pl-4 text-right font-medium">Word F1</th>
                    <th scope="col" className="py-1 pl-4 text-right font-medium">CER</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="py-1 pr-2">{r.label}</td>
                      <td className="py-1">{r.engine}</td>
                      <td className="py-1 pl-4 text-right tabular-nums">{r.word_f1.toFixed(2)}</td>
                      <td className="py-1 pl-4 text-right tabular-nums">{r.cer.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-3 rounded-lg border border-dashed border-border-strong px-3 py-2 text-xs">
                <span className="font-medium">Not yet measured</span>
                <span className="text-fg-mute"> · arrives in {m.milestone}</span>
              </p>
            )}
            {m.id === 'ocr' && chosen && <p className="mt-2 text-xs text-fg-mute">Chosen: {chosen}.</p>}
          </li>
        ))}
      </ul>

      <h2 className="mt-8 mb-3 text-sm font-semibold">Monitoring</h2>
      <Arrives what="Drift and coverage monitoring" milestone="M7">
        Input drift (PSI), embedding centroid shift and conformal coverage over time, with retrain promotion gates.
      </Arrives>
    </>
  )
}

/** LLM spend against the monthly cap (decision D1). Members only: RLS returns nothing to anyone else. */
async function Spend() {
  const viewer = await getViewer()
  if (!viewer.member)
    return (
      <Card>
        <CardHeader title="LLM spend" />
        <div className="px-4 py-3 text-sm text-fg-mute">
          <p>Private. Spend figures are shown only to signed-in members, never on the public demo.</p>
          {!viewer.email && (
            <Link href="/login" className="mt-2 inline-block underline decoration-border-strong underline-offset-4 hover:decoration-accent">
              Sign in
            </Link>
          )}
        </div>
      </Card>
    )
  const months = await spendByMonth()
  const thisMonth = new Date().toISOString().slice(0, 7)
  const current = months.find((m) => m.month?.startsWith(thisMonth))
  const spent = Number(current?.spent_usd ?? 0)
  const share = Math.min(1, spent / LLM_BUDGET_USD)
  const warn = share >= 0.8
  return (
    <Card>
      <CardHeader title="LLM spend this month" action={<span className="text-xs text-fg-mute">Members only</span>} />
      <div className="px-4 py-3">
        <p className="text-3xl font-semibold tabular-nums">
          {usd(spent)}
          <span className="text-base font-normal text-fg-mute"> of {usd(LLM_BUDGET_USD)}</span>
        </p>
        <div
          role="meter"
          aria-label="LLM spend against the monthly cap"
          aria-valuemin={0}
          aria-valuemax={LLM_BUDGET_USD}
          aria-valuenow={spent}
          className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2"
        >
          <span className={warn ? 'block h-full bg-accent' : 'block h-full bg-fg'} style={{ width: `${share * 100}%` }} />
        </div>
        <p className="mt-2 text-xs text-fg-mute">
          {current ? `${current.completed_calls} completed calls` : 'No calls logged this month'} · calls stop at 80% unless
          acknowledged{warn ? ' · over the warning line' : ''}
        </p>
        {months.length > 1 && (
          <ul className="mt-3 space-y-1 border-t border-border pt-2 text-xs text-fg-mute">
            {months
              .filter((m) => m !== current)
              .map((m) => (
                <li key={m.month} className="flex justify-between">
                  <span>{m.month?.slice(0, 7)}</span>
                  <span className="tabular-nums">{usd(Number(m.spent_usd ?? 0))}</span>
                </li>
              ))}
          </ul>
        )}
      </div>
    </Card>
  )
}
