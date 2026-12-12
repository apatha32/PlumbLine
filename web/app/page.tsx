import Link from 'next/link'
import { Suspense } from 'react'
import { ModelStatus } from '@/components/ModelStatus'
import { PageHeader, Skeleton, SyntheticBadge } from '@/components/ui'
import { listProjects, projectCode, projectTitle } from '@/lib/data'
import { num } from '@/lib/format'

export default function Home() {
  return (
    <>
      <PageHeader eyebrow="Projects" title="Pick a project">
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
    <ul className="grid gap-3 md:grid-cols-2">
      {projects.map((p) => (
        <li key={p.id} className="enter">
          <Link
            href={`/p/${p.id}`}
            className="block h-full rounded-xl border border-border bg-surface p-4 transition-colors duration-150 hover:border-border-strong"
          >
            <p className="flex items-center gap-2 font-mono text-xs text-fg-mute">
              {projectCode(p.name) ?? 'Demo'} {p.is_synthetic && <SyntheticBadge />}
            </p>
            <h2 className="mt-1 font-semibold">{projectTitle(p.name)}</h2>
            {p.stats && (
              <p className="mt-3 text-sm text-fg-mute">
                {num(p.stats.documents)} documents · {num(p.stats.pages)} pages · {num(p.stats.sections)} sections ·{' '}
                {num(p.stats.questions)} questions
              </p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function ProjectsSkeleton() {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
  )
}
