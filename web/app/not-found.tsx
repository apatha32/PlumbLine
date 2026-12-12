import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="label text-fg-mute">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Not here</h1>
      <p className="mt-2 text-sm text-fg-mute">
        This page doesn’t exist, or it holds data the public demo can’t show.
      </p>
      <Link href="/" className="mt-4 inline-block underline decoration-border-strong underline-offset-4 hover:decoration-accent">
        Back to projects
      </Link>
    </div>
  )
}
