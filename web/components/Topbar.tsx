import Link from 'next/link'
import { Suspense } from 'react'
import { getViewer } from '@/lib/viewer'
import { MenuButton, ScopeSwitch, SearchButton, ThemeToggle } from './controls'
import { Skeleton } from './ui'

export function Topbar() {
  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-bg px-3 md:px-6">
        <MenuButton />
        <SearchButton />
        <div className="ml-auto flex items-center gap-2">
          <Suspense fallback={<Skeleton className="h-8 w-48" />}>
            <ViewerControls />
          </Suspense>
          <ThemeToggle />
        </div>
      </header>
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
          <button type="submit" className="h-8 rounded-md border border-border px-2.5 text-sm hover:border-border-strong">
            Sign out
          </button>
        </form>
      ) : (
        <Link href="/login" className="flex h-8 items-center rounded-md border border-border px-2.5 text-sm hover:border-border-strong">
          Sign in
        </Link>
      )}
    </>
  )
}

async function DemoBanner() {
  const viewer = await getViewer()
  if (viewer.email) return null
  return (
    <p className="border-b border-border bg-surface px-4 py-1.5 text-center text-xs text-fg-mute md:px-6">
      <strong className="font-medium text-fg">Public demo</strong> · real public bid documents, read-only. No
      synthetic data, no spend figures, no AI calls.
    </p>
  )
}
