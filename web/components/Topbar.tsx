import { Suspense } from 'react'
import { getViewer } from '@/lib/viewer'
import { MenuButton, ScopeSwitch, SearchButton, ThemeToggle } from './controls'
import { Skeleton } from './ui'

export function Topbar() {
  return (
    <>
      {/* A floating pill, like the launch page's nav. */}
      <div className="sticky top-0 z-20 px-3 pt-3 md:px-6">
        <header className="glass flex h-14 items-center gap-2 rounded-full px-2.5">
          <MenuButton />
          <SearchButton />
          <div className="ml-auto flex items-center gap-2">
            <Suspense fallback={<Skeleton className="h-9 w-40 rounded-full" />}>
              <ViewerControls />
            </Suspense>
            <ThemeToggle />
          </div>
        </header>
      </div>
      <Suspense>
        <DemoBanner />
      </Suspense>
    </>
  )
}

async function ViewerControls() {
  const viewer = await getViewer()
  return (
    <>
      <ScopeSwitch scope={viewer.scope} member={viewer.member} />
      {viewer.email ? (
        <form action="/auth/signout" method="post" className="flex items-center gap-2">
          <span className="hidden max-w-40 truncate text-xs text-fg-mute lg:inline" title={viewer.email}>
            {viewer.email}
          </span>
          <button type="submit" className="h-9 rounded-full bg-paper px-4 text-sm font-medium text-ink hover:bg-white">
            Sign out
          </button>
        </form>
      ) : null}
    </>
  )
}

async function DemoBanner() {
  const viewer = await getViewer()
  if (viewer.email) return null
  return (
    <p className="mx-3 mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-fg-mute md:mx-6">
      <span className="label inline-flex items-center gap-1.5 rounded-full border border-dashed border-accent-fg px-2 py-0.5 text-[0.625rem] text-accent-fg">
        <span aria-hidden className="size-1.5 rounded-full bg-accent" />
        Public demo
      </span>
      Real public bid documents, read-only. No synthetic data, no spend figures, no AI calls.
    </p>
  )
}
