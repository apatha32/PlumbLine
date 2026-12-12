'use client'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md py-16 text-center">
      <p className="label text-fg-mute">Error</p>
      <h1 className="mt-2 text-2xl font-semibold">Something went wrong loading this page</h1>
      <p className="mt-2 text-sm text-fg-mute">
        The data service may be unavailable. {error.digest ? `Reference: ${error.digest}.` : null}
      </p>
      <button type="button" onClick={reset} className="mt-4 h-9 rounded-md border border-border px-3 text-sm hover:border-border-strong">
        Try again
      </button>
    </div>
  )
}
