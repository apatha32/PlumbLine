import { listProjects } from '@/lib/data'
import { getViewer } from '@/lib/viewer'
import { Mark, Skeleton } from './ui'
import { SidebarNav } from './SidebarNav'

export async function Sidebar() {
  const [projects, viewer] = await Promise.all([listProjects(), getViewer()])
  return (
    <SidebarNav
      projects={projects.map((p) => ({ id: p.id, name: p.name, synthetic: p.is_synthetic }))}
      member={viewer.member}
    />
  )
}

export function SidebarFallback() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-border bg-surface px-3 py-4 lg:block">
      <div className="flex items-center gap-2 px-2 text-[0.95rem] font-semibold">
        <Mark /> Plumbline
      </div>
      <Skeleton className="mt-6 h-10" />
      <div className="mt-6 space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-7" />
        ))}
      </div>
    </aside>
  )
}
