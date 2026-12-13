import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { InboxControls, RowKeys } from '@/components/InboxControls'
import { Empty, MilestoneTag, PageHeader, Skeleton, SyntheticBadge, cx } from '@/components/ui'
import { getProject, listRfis } from '@/lib/data'
import { day, num } from '@/lib/format'

export const metadata = { title: 'RFI inbox' }

type Props = PageProps<'/p/[projectId]/rfis'>

export default function InboxPage(props: Props) {
  return (
    <>
      <PageHeader index="04" eyebrow="RFI inbox" sheet="R-401" title="Questions.">
        Real projects hold bidder questions answered in published addenda. Construction-phase RFIs come from
        labelled synthetic logs until real logs arrive. Prediction columns are here now and fill in as their models
        ship.
      </PageHeader>
      <Suspense fallback={<Skeleton className="mb-3 h-14" />}>
        <InboxControls />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Inbox {...props} />
      </Suspense>
      <RowKeys />
    </>
  )
}

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined)

async function Inbox({ params, searchParams }: Props) {
  const [{ projectId }, sp] = await Promise.all([params, searchParams])
  const project = await getProject(projectId)
  if (!project) notFound()
  const rows = await listRfis(projectId, { q: one(sp.q), status: one(sp.status), sort: one(sp.sort), dir: one(sp.dir) })
  const filtered = Boolean(one(sp.q) || one(sp.status))
  const pending = (m: string, what: string) => (
    <span className="text-fg-mute" title={`${what} arrives in ${m}`}>
      <span aria-hidden>—</span>
      <span className="sr-only">Not yet predicted: arrives in {m}</span>
    </span>
  )
  return (
    <>
      <p className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-mute" role="status">
        <span>
          {num(rows.length)} {rows.length === 1 ? 'question' : 'questions'}
          {filtered ? ' match' : ''}
        </span>
        <span>Trade and close time arrive in M3; risk and blocked activities in M4. Nothing is shown until a model makes it.</span>
      </p>
      {rows.length === 0 ? (
        <Empty title={filtered ? 'No questions match' : 'No questions in this project'}>
          {filtered ? 'Try fewer words or clear the status filter.' : null}
        </Empty>
      ) : (
        <div className="overflow-x-auto sheet rounded-2xl">
          <table className="w-full min-w-[64rem] text-left text-sm">
            <caption className="sr-only">Questions in this project. Press j and k to move between rows.</caption>
            <thead className="border-b border-border text-xs text-fg-mute">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">No.</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Question</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{project.is_synthetic ? 'Opened' : 'Source'}</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Refs</th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  <span className="flex items-center gap-1.5">Trade <MilestoneTag milestone="M3" /></span>
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  <span className="flex items-center gap-1.5">Close P50/P80 <MilestoneTag milestone="M3" /></span>
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  <span className="flex items-center gap-1.5">Risk <MilestoneTag milestone="M4" /></span>
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  <span className="flex items-center gap-1.5">Blocks <MilestoneTag milestone="M4" /></span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id} data-refs={r.references} className="enter align-top hover:bg-surface-2">
                  <td className="px-4 py-2.5 font-mono text-xs whitespace-nowrap">
                    <Link
                      data-row-link
                      href={`/p/${projectId}/rfis/${r.id}`}
                      className="rounded underline decoration-border-strong underline-offset-4 hover:decoration-accent"
                    >
                      {r.number}
                    </Link>
                  </td>
                  <td className="max-w-[28rem] px-3 py-2.5">
                    <span className="line-clamp-2">{r.subject ?? r.question}</span>
                    {r.is_synthetic && <SyntheticBadge className="mt-1" />}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className={cx('inline-flex items-center gap-1.5', r.status === 'open' ? 'text-accent-fg' : 'text-fg-mute')}>
                      <span aria-hidden className={cx('size-1.5 rounded-full', r.status === 'open' ? 'bg-accent' : 'bg-fg-mute')} />
                      {r.status === 'closed' ? (r.phase === 'bid' ? 'Answered' : 'Closed') : r.status === 'open' ? 'Open' : 'Unknown'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-xs whitespace-nowrap text-fg-mute">
                    {r.phase === 'bid' && r.source
                      ? `${r.source.addendum_no ? `Addendum ${r.source.addendum_no}` : 'Addendum'}, p. ${r.source_page ?? '—'}`
                      : day(r.opened_at)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{r.references || <span className="text-fg-mute">0</span>}</td>
                  <td className="px-3 py-2.5">{pending('M3', 'Trade routing')}</td>
                  <td className="px-3 py-2.5">{pending('M3', 'Close-time prediction')}</td>
                  <td className="px-3 py-2.5">{pending('M4', 'Schedule risk')}</td>
                  <td className="px-4 py-2.5">{pending('M4', 'Blocked activities')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
