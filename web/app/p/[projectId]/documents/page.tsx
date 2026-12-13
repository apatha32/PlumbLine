import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Empty, PageHeader, Skeleton, SyntheticBadge } from '@/components/ui'
import { citationHref, getProject, listDocuments, type Issue } from '@/lib/data'
import { DOC_KIND, num, pct } from '@/lib/format'

export const metadata = { title: 'Documents' }

export default function DocumentsPage({ params }: PageProps<'/p/[projectId]/documents'>) {
  return (
    <>
      <PageHeader index="02" eyebrow="Document library" sheet="D-201" title="Documents.">
        Every document with its pages, where each page’s text came from, and the problems found in it. Text comes from
        the PDF’s own text layer when it has a usable one; otherwise the page is OCR’d with Tesseract.
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Documents params={params} />
      </Suspense>
    </>
  )
}

async function Documents({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params
  const project = await getProject(projectId)
  if (!project) notFound()
  const docs = await listDocuments(projectId)
  if (!docs.length)
    return (
      <Empty title="No documents in this project">
        {project.is_synthetic
          ? 'Synthetic projects hold generated RFI logs only. Their documents are the real project’s.'
          : 'Nothing has been ingested for this project yet.'}
      </Empty>
    )
  const issuesTotal = docs.reduce((a, d) => a + d.issues.length, 0)
  return (
    <>
      <p className="mb-3 text-sm text-fg-mute">
        {docs.length} documents · {num(docs.reduce((a, d) => a + (d.stats?.pages ?? 0), 0))} pages ·{' '}
        {issuesTotal ? `${issuesTotal} data-quality issues flagged below` : 'no data-quality issues'}
      </p>
      <div className="overflow-x-auto sheet rounded-2xl">
        <table className="w-full min-w-[52rem] text-left text-sm">
          <caption className="sr-only">Documents in this project, with text sources and data-quality issues</caption>
          <thead className="border-b border-border text-xs text-fg-mute">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Document</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Kind</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Pages</th>
              <th scope="col" className="w-56 px-3 py-2.5 font-medium">Text source</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium" title="Emails and phone numbers removed from the text">
                PII removed
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">Issues</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {docs.map((d) => {
              const s = d.stats
              const pages = s?.pages ?? 0
              return (
                <tr key={d.id} className="enter align-top">
                  <td className="px-4 py-3">
                    <Link href={citationHref(projectId, d.id, 1)} className="font-medium underline decoration-border-strong underline-offset-4 hover:decoration-accent">
                      {d.title}
                    </Link>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-fg-mute">
                      {d.addendum_no ? `Addendum ${d.addendum_no}` : null}
                      {d.is_synthetic && <SyntheticBadge />}
                      {s && s.images < pages && pages > 0 && (
                        <span title="Pages without a published image show their text only">{num(s.images)} of {num(pages)} page images</span>
                      )}
                    </span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-fg-mute">{DOC_KIND[d.kind] ?? d.kind}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{num(pages)}</td>
                  <td className="px-3 py-3">{s && pages > 0 ? <SourceBar s={s} /> : <span className="text-fg-mute">—</span>}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{num(s?.pii_redactions)}</td>
                  <td className="px-4 py-3">
                    {d.issues.length ? <Issues issues={d.issues} projectId={projectId} documentId={d.id} /> : <span className="text-fg-mute">None</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

function SourceBar({ s }: { s: { pages: number; text_layer: number; ocr: number; blank: number; ocr_pending: number } }) {
  const parts = [
    { label: 'Text layer', n: s.text_layer, cls: 'bg-fg/70' },
    { label: 'OCR', n: s.ocr, cls: 'bg-accent' },
    { label: 'Blank', n: s.blank + s.ocr_pending, cls: 'bg-border-strong' },
  ].filter((p) => p.n > 0)
  const summary = parts.map((p) => `${p.label} ${p.n} (${pct(p.n, s.pages)})`).join(', ')
  return (
    <div>
      <div role="img" aria-label={`Text source: ${summary}`} className="flex h-2 gap-[2px] overflow-hidden rounded-full">
        {parts.map((p) => (
          <span key={p.label} className={p.cls} style={{ flex: `${p.n} 1 0%` }} title={`${p.label}: ${p.n} pages`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-fg-mute" aria-hidden>
        {parts.map((p) => `${p.label} ${pct(p.n, s.pages)}`).join(' · ')}
      </p>
    </div>
  )
}

function Issues({ issues, projectId, documentId }: { issues: Issue[]; projectId: string; documentId: string }) {
  return (
    <details className="group">
      <summary className="cursor-pointer list-none text-accent-fg">
        <span className="inline-flex items-center gap-1">
          <span aria-hidden className="transition-transform duration-150 group-open:rotate-90">›</span>
          {issues.length} {issues.length === 1 ? 'issue' : 'issues'}
        </span>
      </summary>
      <ul className="mt-2 space-y-2">
        {issues.map((i, n) => {
          const page = typeof i.page === 'number' ? i.page : typeof i.page === 'string' ? Number.parseInt(i.page, 10) : null
          return (
            <li key={n} className="text-xs leading-relaxed">
              <span className="font-medium">{i.type}</span>
              <span className="block text-fg-mute">{i.detail}</span>
              {page ? (
                <Link href={citationHref(projectId, documentId, page)} className="underline decoration-border-strong underline-offset-2 hover:decoration-accent">
                  Page {i.page}
                </Link>
              ) : null}
            </li>
          )
        })}
      </ul>
    </details>
  )
}
