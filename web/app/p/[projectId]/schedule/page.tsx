import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { MilestoneTag, PageHeader, Skeleton } from '@/components/ui'
import { getProject } from '@/lib/data'

export const metadata = { title: 'Schedule' }

export default function SchedulePage({ params }: PageProps<'/p/[projectId]/schedule'>) {
  return (
    <>
      <PageHeader index="05" eyebrow={<>Schedule <MilestoneTag milestone="M4" /></>} sheet="P-501" title="Schedule.">
        Activities on a timeline, with the RFIs that block them and the chance each one slips. The layout is ready;
        the schedule layer arrives in M4.
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Schedule params={params} />
      </Suspense>
    </>
  )
}

const LANES = ['Mobilization', 'Demolition', 'Structure', 'Roofing', 'Mechanical rough-in', 'Electrical rough-in', 'Finishes', 'Closeout']

async function Schedule({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params
  const project = await getProject(projectId)
  if (!project) notFound()
  return (
    <section aria-labelledby="gantt-empty" className="relative overflow-hidden sheet rounded-2xl">
      {/* The empty Gantt frame: lanes and a time axis with no bars. Lane names are generic placeholders, not activities. */}
      <div aria-hidden className="grid grid-cols-[10rem_1fr] text-xs text-fg-mute opacity-60">
        <div className="border-r border-b border-border px-3 py-2">Activity</div>
        <div className="grid grid-cols-12 border-b border-border">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="border-l border-border px-2 py-2 first:border-l-0">
              W{i + 1}
            </div>
          ))}
        </div>
        {LANES.map((lane) => (
          <div key={lane} className="contents">
            <div className="border-r border-b border-border px-3 py-2.5">{lane}</div>
            <div className="grid grid-cols-12 border-b border-border">
              {Array.from({ length: 12 }, (_, i) => (
                <div key={i} className="border-l border-dashed border-border first:border-l-0" />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="absolute inset-0 grid place-items-center bg-bg/70 p-4">
        <div className="glass max-w-lg rounded-xl p-5">
          <h2 id="gantt-empty" className="flex items-center gap-2 font-semibold">
            No schedule for this project yet <MilestoneTag milestone="M4" />
          </h2>
          <div className="mt-2 space-y-2 text-sm leading-relaxed text-fg-mute">
            <p>
              {project.is_synthetic
                ? 'Synthetic schedules are part of M4. This project’s synthetic RFI log has no schedule to attach to yet.'
                : 'Public bid packages don’t include a contractor’s schedule: the baseline is built after award, so none of these four packages has one.'}
            </p>
            <p>
              M4 parses P6 (XER) and MS Project (XML) schedules, links RFIs to the activities they block, and simulates
              slip risk. Where no published agency schedule exists, M4 uses a synthetic schedule over the project’s real
              spec divisions, labelled synthetic everywhere it appears.
            </p>
            <p className="text-xs">Lane names in the frame behind this note are layout placeholders, not activities.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
