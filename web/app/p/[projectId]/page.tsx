import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ModelStatus } from '@/components/ModelStatus'
import { Card, CardHeader, PageHeader, Skeleton, SyntheticBadge, TextLink, cx } from '@/components/ui'
import { getProject, latestIssues, listRfis, projectCode, projectTitle } from '@/lib/data'
import { num, plural } from '@/lib/format'

export default function OverviewPage({ params }: PageProps<'/p/[projectId]'>) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview params={params} />
    </Suspense>
  )
}

async function Overview({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params
  const project = await getProject(projectId)
  if (!project) notFound()
  const s = project.stats
  const code = projectCode(project.name)
  const [rfis, issues] = await Promise.all([listRfis(projectId, {}), latestIssues()])
  const projectIssues = !project.is_synthetic && code ? issues.filter((i) => i.project === code) : []
  const base = `/p/${projectId}`

  const tiles = [
    {
      label: 'Documents processed',
      value: num(s?.documents),
      note: `${num(s?.pages)} pages read`,
      href: `${base}/documents`,
    },
    {
      label: 'Spec sections',
      value: num(s?.sections),
      note: 'segmented from the spec book',
      href: `${base}/viewer`,
    },
    {
      label: 'Drawing sheets',
      value: num(s?.sheets),
      note: s?.sheets_unresolved ? `${num(s.sheets_unresolved)} without a readable sheet number` : 'all identified',
      href: `${base}/viewer?tab=drawings`,
    },
    {
      label: 'Open questions',
      value: num(s?.open_questions),
      note: project.is_synthetic
        ? `of ${plural(s?.questions ?? 0, 'synthetic RFI')}`
        : `all ${num(s?.questions)} bid questions were answered in addenda`,
      href: `${base}/rfis`,
    },
  ]

  return (
    <>
      <PageHeader
        index="01"
        sheet="A-101 · Overview"
        eyebrow={
          <>
            {code ?? 'Demo'} {project.is_synthetic && <SyntheticBadge />}
          </>
        }
        title={projectTitle(project.name)}
      >
        {project.owner_org && project.owner_org !== 'synthetic' ? `Owner: ${project.owner_org}. ` : null}
        {project.is_synthetic
          ? 'A synthetic RFI log generated on this real project’s structure. It validates the pipeline, not real-world performance.'
          : 'Public bid package: spec book, drawing set, addenda and bid results.'}
      </PageHeader>

      <ul className="sheet grid grid-cols-2 overflow-hidden rounded-2xl lg:grid-cols-4">
        {tiles.map((t, i) => (
          <li
            key={t.label}
            className={cx('border-border', i % 2 === 1 && 'border-l', i >= 2 && 'border-t lg:border-t-0', i === 2 && 'lg:border-l')}
          >
            <Link href={t.href} className="enter group block h-full p-5 transition-colors duration-150 hover:bg-surface-2/60 md:p-6">
              <p className="label flex items-center justify-between gap-2 text-fg-mute">
                {t.label}
                <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">
                  →
                </span>
              </p>
              <p className="display mt-3 text-4xl tabular-nums md:text-5xl">{t.value}</p>
              <p className="mt-2 text-xs leading-snug text-fg-mute">{t.note}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <ModelStatus compact />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Questions" action={<TextLink href={`${base}/rfis`} className="text-xs">Open inbox</TextLink>} />
          {rfis.length ? (
            <ul className="divide-y divide-border">
              {rfis.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <Link href={`${base}/rfis/${r.id}`} className="flex gap-3 px-4 py-2.5 text-sm hover:bg-surface-2">
                    <span className="w-16 shrink-0 font-mono text-xs leading-5 text-fg-mute">{r.number}</span>
                    <span className="line-clamp-1 flex-1">{r.subject ?? r.question}</span>
                    {r.is_synthetic && <SyntheticBadge />}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-sm text-fg-mute">No questions in this project.</p>
          )}
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Data quality" action={<TextLink href={`${base}/documents`} className="text-xs">Documents</TextLink>} />
          <div className="px-4 py-3 text-sm">
            {project.is_synthetic ? (
              <p className="text-fg-mute">Data-quality checks cover real documents. This project has none.</p>
            ) : projectIssues.length ? (
              <>
                <p>{plural(projectIssues.length, 'issue')} found in this project’s documents.</p>
                <ul className="mt-2 space-y-1.5 text-fg-mute">
                  {[...new Set(projectIssues.map((i) => i.type))].map((type) => (
                    <li key={type} className="flex justify-between gap-3">
                      <span>{type}</span>
                      <span className="tabular-nums text-fg">{projectIssues.filter((i) => i.type === type).length}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-fg-mute">No issues found in this project’s documents.</p>
            )}
            {s && (s.references_total ?? 0) > 0 && (
              <p className="mt-3 border-t border-border pt-3 text-fg-mute">
                {num(s.references_resolved)} of {num(s.references_total)} section and sheet references in the questions
                resolve to a page.
              </p>
            )}
          </div>
        </Card>
      </div>
    </>
  )
}

function OverviewSkeleton() {
  return (
    <>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-8 w-2/3" />
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="mt-6 h-40" />
    </>
  )
}
