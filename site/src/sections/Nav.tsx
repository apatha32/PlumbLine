import { useEffect, useState } from 'react'
import { nav, site } from '../content'
import { GitHubIcon } from '../components/Buttons'
import { Wordmark } from '../components/Wordmark'

type NavLink = { label: string; href: string; current?: boolean }

/** Shared by the launch page and the Build Dashboard; each passes its own links. */
export function Nav({
  links = nav.links,
  homeHref = '#top',
  homeLabel = 'Plumbline, back to top',
}: {
  links?: readonly NavLink[]
  homeHref?: string
  homeLabel?: string
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6 md:pt-5">
      <a
        href="#main"
        className="glass sr-only rounded-full px-4 py-2 focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50"
      >
        Skip to content
      </a>
      <nav aria-label="Primary" className="glass mx-auto max-w-6xl rounded-full bg-ink/70">
        <div className="flex h-14 items-center justify-between gap-4 pr-2 pl-4 md:pl-5">
          <a href={homeHref} aria-label={homeLabel} className="rounded-full">
            <Wordmark />
          </a>
          <ul className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  aria-current={l.current ? 'page' : undefined}
                  className={`rounded-full px-3 py-2 text-sm transition-colors hover:bg-white/5 hover:text-paper ${
                    l.current ? 'text-paper' : 'text-mute'
                  }`}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <a
              href={site.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-paper px-4 text-sm font-medium text-ink transition-colors hover:bg-white"
            >
              <GitHubIcon />
              {nav.githubLabel}
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-full hover:bg-white/5 lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
              <svg viewBox="0 0 20 20" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5">
                {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 7h14M3 13h14" />}
              </svg>
            </button>
          </div>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="glass mx-auto mt-2 max-w-6xl rounded-3xl bg-ink/85 p-2 lg:hidden">
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  aria-current={l.current ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-2xl px-4 py-3 text-paper hover:bg-white/5"
                >
                  {l.label}
                  <span className="label text-mute">→</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  )
}
