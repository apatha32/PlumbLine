import Link from 'next/link'
import { Suspense } from 'react'
import { ModelStatus } from '@/components/ModelStatus'
import { PageHeader, Skeleton, SyntheticBadge, cx } from '@/components/ui'
import { listProjects, projectCode, projectTitle } from '@/lib/data'
import { num } from '@/lib/format'

export default function Home() {
  return (
    <>
      <PageHeader index="00" eyebrow="Projects" sheet="A-000 · Index" title="Pick a project.">
        Four real public bid packages from Washington State Parks, read page by page. Predictions arrive milestone by
        milestone; until then each one shows when it lands.
      </PageHeader>
      <Suspense fallback={<ProjectsSkeleton />}>
        <Projects />
      </Suspense>
      <div className="mt-8">
        <ModelStatus />
      </div>
    </>
  )
}

async function Projects() {
  const projects = await listProjects()
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {projects.map((p, i) => (
        <li key={p.id} className="enter">
          <Link
            href={`/p/${p.id}`}
            className={cx(
              'sheet group flex h-full flex-col rounded-2xl p-5 transition-shadow duration-150 hover:shadow-[inset_0_0_0_1px_var(--border-strong)]',
              !p.is_synthetic && 'rim',
            )}
          >
            <p className="label flex items-center gap-2 text-fg-mute">
              <span className="tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-accent-fg">{projectCode(p.name) ?? 'Demo'}</span>
              {p.is_synthetic && <SyntheticBadge />}
              <span aria-hidden className="ml-auto transition-transform duration-200 group-hover:translate-x-0.5">
                →
              </span>
            </p>
            <h2 className="mt-3 mb-5 text-lg leading-snug font-semibold tracking-tight">{projectTitle(p.name)}</h2>
            {p.stats && (
              <dl className="mt-auto grid grid-cols-4 gap-2 border-t border-border pt-4">
                {(
                  [
                    ['Documents', p.stats.documents],
                    ['Pages', p.stats.pages],
                    ['Sections', p.stats.sections],
                    ['Questions', p.stats.questions],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="label truncate text-[0.625rem] text-fg-mute">{label}</dt>
                    <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{num(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function ProjectsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-44 rounded-2xl" />
      ))}
    </div>
  )
}
