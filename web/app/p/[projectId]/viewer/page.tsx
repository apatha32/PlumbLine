import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Empty, PageHeader, Skeleton, cx } from '@/components/ui'
import { DIVISIONS } from '@/lib/csi'
import { citationHref, getProject, sectionTree, sheetIndex } from '@/lib/data'
import { plural } from '@/lib/format'

export const metadata = { title: 'Specs & drawings' }

export default function ViewerIndex(props: PageProps<'/p/[projectId]/viewer'>) {
  return (
    <>
      <PageHeader eyebrow="Spec & drawing viewer" title="Specs & drawings">
        Browse the spec book by CSI division and section, or the drawing set by sheet. Every entry opens the page with
        its heading or sheet number highlighted.
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Browse {...props} />
      </Suspense>
    </>
  )
}

async function Browse({ params, searchParams }: PageProps<'/p/[projectId]/viewer'>) {
  const [{ projectId }, sp] = await Promise.all([params, searchParams])
  const project = await getProject(projectId)
  if (!project) notFound()
  const tab = sp.tab === 'drawings' ? 'drawings' : 'specs'
  const base = `/p/${projectId}/viewer`
  return (
    <>
      <div role="tablist" aria-label="Browse by" className="mb-4 inline-flex rounded-lg border border-border p-0.5">
        {(['specs', 'drawings'] as const).map((t) => (
          <Link
            key={t}
            role="tab"
            aria-selected={tab === t}
            href={t === 'specs' ? base : `${base}?tab=drawings`}
            className={cx('rounded-md px-3 py-1.5 text-sm transition-colors duration-150', tab === t ? 'bg-fg text-bg' : 'text-fg-mute hover:text-fg')}
          >
            {t === 'specs' ? 'Spec sections' : 'Drawing sheets'}
          </Link>
        ))}
      </div>
      <div role="tabpanel">{tab === 'specs' ? <Specs projectId={projectId} /> : <Drawings projectId={projectId} />}</div>
    </>
  )
}

async function Specs({ projectId }: { projectId: string }) {
  const tree = await sectionTree(projectId)
  if (!tree.length) return <Empty title="No spec sections">This project has no segmented spec book.</Empty>
  return (
    <div className="columns-1 gap-4 lg:columns-2">
      {tree.map(({ division, sections }) => (
        <details key={division} open={tree.length <= 6} className="enter mb-4 break-inside-avoid rounded-xl border border-border bg-surface">
          <summary className="flex cursor-pointer list-none items-baseline gap-3 px-4 py-2.5">
            <span className="font-mono text-sm text-accent-fg">{division}</span>
            <span className="flex-1 text-sm font-semibold">{DIVISIONS[division] ?? `Division ${division}`}</span>
            <span className="text-xs text-fg-mute">{plural(sections.length, 'section')}</span>
          </summary>
          <ul className="border-t border-border py-1">
            {sections.map((s) => (
              <li key={s.id}>
                <Link
                  href={citationHref(projectId, s.document_id, s.page_start, s.span)}
                  className="flex items-baseline gap-3 px-4 py-1.5 text-sm hover:bg-surface-2"
                >
                  <span className="w-20 shrink-0 font-mono text-xs text-fg-mute">{s.csi_number}</span>
                  <span className="flex-1">{s.title ?? <span className="text-fg-mute">Untitled in the document</span>}</span>
                  <span className="shrink-0 text-xs text-fg-mute">
                    p. {s.page_start}
                    {s.page_end > s.page_start ? `–${s.page_end}` : ''}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  )
}

async function Drawings({ projectId }: { projectId: string }) {
  const groups = await sheetIndex(projectId)
  if (!groups.length) return <Empty title="No drawing sheets">This project has no drawing set.</Empty>
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {groups.map(({ discipline, sheets }) => (
        <section key={discipline} className="enter rounded-xl border border-border bg-surface">
          <h2 className="flex items-baseline justify-between border-b border-border px-4 py-2.5 text-sm font-semibold capitalize">
            {discipline === 'unresolved' ? 'No readable sheet number' : discipline}
            <span className="text-xs font-normal normal-case text-fg-mute">{plural(sheets.length, 'sheet')}</span>
          </h2>
          <ul className="grid grid-cols-2 gap-px py-1 sm:grid-cols-3">
            {sheets.map((s) => (
              <li key={s.id}>
                <Link
                  href={citationHref(projectId, s.document_id, s.page_no, s.span)}
                  className="flex items-baseline justify-between gap-2 px-4 py-1.5 text-sm hover:bg-surface-2"
                >
                  <span className="font-mono">{s.sheet_number ?? '—'}</span>
                  <span className="text-xs text-fg-mute">p. {s.page_no}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
