import { footer, footnotes, images, site } from '../content'
import { Mark } from '../components/Wordmark'

const YEAR = new Date().getFullYear()

export function Footer() {
  const credits = Object.values(images)
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-ink">
      <div className="mx-auto max-w-7xl px-5 pt-20 pb-10 md:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-6">
            <p className="text-2xl font-semibold tracking-tight">{footer.builtBy}</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {footer.links.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    {...(l.placeholder
                      ? { 'aria-disabled': true, title: 'Link coming soon', onClick: (e) => e.preventDefault() }
                      : { target: '_blank', rel: 'noopener noreferrer' })}
                    className="glass glass-spec inline-flex h-10 items-center rounded-full px-4 text-sm text-paper hover:bg-white/10"
                  >
                    {l.label}
                    {!l.placeholder && <span className="sr-only">(opens in a new tab)</span>}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-8 max-w-md text-sm leading-relaxed text-mute">{footer.note}</p>
            <a
              href={footer.decisions.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm text-paper underline decoration-accent/60 underline-offset-4 hover:decoration-accent"
            >
              {footer.decisions.label}: why each technical choice was made
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
          <div className="md:col-span-6">
            <p className="label text-[0.65rem] text-mute">Stack</p>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 font-mono text-sm text-paper/85">
              {footer.stack.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="label mt-8 text-[0.65rem] text-mute">Credits</p>
            <p className="mt-3 text-sm leading-relaxed text-mute">
              {footer.creditsLead}{' '}
              {credits.map((c, i) => (
                <span key={c.name}>
                  <a href={c.credit.url} target="_blank" rel="noopener noreferrer" className="underline decoration-white/25 underline-offset-4 hover:text-paper">
                    {c.credit.photographer}
                  </a>
                  {i < credits.length - 1 ? ', ' : '.'}
                </span>
              ))}{' '}
              Unsplash License.
            </p>
            {footnotes.length > 0 && (
              <ol className="mt-6 space-y-1 text-xs text-mute">
                {footnotes.map((f) => (
                  <li key={f.id} id={`fn-${f.id}`}>
                    [{f.id}] <a href={f.url} className="underline">{f.text}</a>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Decorative oversized wordmark, drawn as SVG so it is not treated as body text */}
        <svg aria-hidden viewBox="0 0 1000 190" className="mt-20 w-full select-none">
          <text x="-6" y="160" fill="rgb(255 255 255 / 0.06)" fontSize="232" fontWeight="600" letterSpacing="-14" fontFamily="var(--font-sans)">
            Plumbline
          </text>
        </svg>
        <div className="label mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[0.65rem] text-mute">
          <span className="inline-flex items-center gap-2">
            <Mark className="size-4" /> © {YEAR} Plumbline · In development
          </span>
          <a href={site.repoUrl} target="_blank" rel="noopener noreferrer" className="hover:text-paper">
            Source on GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </footer>
  )
}
