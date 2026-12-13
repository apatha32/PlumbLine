import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense, type ReactNode } from 'react'
import { ViewerPanes } from '@/components/ViewerPanes'
import { Arrives, Badge, Skeleton, SyntheticBadge, cx } from '@/components/ui'
import { citationHref, getDocument, getPage, getProject, getSpan, pageNoOf } from '@/lib/data'
import { pageImageUrl } from '@/lib/env'
import { DOC_KIND, METHOD, num } from '@/lib/format'

export const metadata = { title: 'Viewer' }

type Props = PageProps<'/p/[projectId]/viewer/[documentId]/[pageNo]'>

export default function ViewerPage(props: Props) {
  return (
    <Suspense fallback={<ViewerSkeleton />}>
      <Viewer {...props} />
    </Suspense>
  )
}

async function Viewer({ params, searchParams }: Props) {
  const [{ projectId, documentId, pageNo: raw }, sp] = await Promise.all([params, searchParams])
  const pageNo = Number.parseInt(raw, 10)
  const spanId = typeof sp.span === 'string' ? sp.span : null
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 200) : ''
  const [project, document] = await Promise.all([getProject(projectId), getDocument(documentId)])
  if (!project || !document || document.project_id !== projectId || !Number.isFinite(pageNo)) notFound()

  // A citation to a span on another page goes to that page.
  const span = spanId ? await getSpan(spanId) : null
  const data = await getPage(documentId, pageNo)
  if (!data) notFound()
  if (span && span.page_id !== data.page.id) {
    const target = await pageNoOf(span.page_id)
    if (target) redirect(citationHref(projectId, documentId, target, span.id))
  }
  const { page, sections, sheet } = data
  const pageCount = document.page_count ?? pageNo
  const keep = (n: number) => citationHref(projectId, documentId, n, null, q || undefined)
  const prevHref = pageNo > 1 ? keep(pageNo - 1) : null
  const nextHref = pageNo < pageCount ? keep(pageNo + 1) : null
  const active = span && span.page_id === page.id ? span : null
  const boxes = (active?.boxes as [number, number, number, number][] | null) ?? []

  const image =
    page.image_path && page.image_width && page.image_height
      ? { src: pageImageUrl(page.image_path), width: page.image_width, height: page.image_height, alt: `${document.title}, page ${pageNo}` }
      : null
  const imageNote = image
    ? page.image_redactions
      ? `${num(page.image_redactions)} personal ${page.image_redactions === 1 ? 'detail' : 'details'} blacked out`
      : 'Rendered from the PDF'
    : document.is_synthetic
      ? 'Synthetic records have no page images.'
      : page.image_redactions !== null && page.image_redactions < page.pii_redactions
        ? 'Image withheld: not every personal detail could be located on the page. The text below is scrubbed.'
        : 'No page image yet. The text is shown on the right.'

  const kind = active?.kind
  const spanLabel =
    kind === 'section_heading' ? 'Section heading' : kind === 'sheet_number' ? 'Sheet number' : kind === 'rfi_question' ? 'Question' : null

  return (
    <>
      <header className="mb-4">
        <div className="label flex items-center gap-3 text-fg-mute">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5">
            <Link href={`/p/${projectId}/documents`} className="hover:text-fg">
              Documents
            </Link>
            <span aria-hidden>/</span>
            <span className="text-fg">{DOC_KIND[document.kind] ?? document.kind}</span>
            {document.is_synthetic && <SyntheticBadge />}
          </nav>
          <span aria-hidden className="h-px min-w-6 flex-1 bg-border-strong" />
          <span aria-hidden className="tabular-nums">S-302 · p. {pageNo}</span>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="display min-w-0 text-2xl md:text-3xl">{document.title}</h1>
          <PageNav pageNo={pageNo} pageCount={pageCount} prevHref={prevHref} nextHref={nextHref} jumpBase={`/p/${projectId}/viewer/${documentId}`} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <Badge>
            {METHOD[page.method] ?? page.method}
            {page.method === 'ocr' && page.ocr_confidence !== null ? ` · confidence ${Math.round(page.ocr_confidence * 100)}%` : ''}
          </Badge>
          {page.garbled_text_layer && <Badge tone="warn">Text layer was garbled: page OCR’d</Badge>}
          {sheet?.sheet_number && <Badge tone="ok">Sheet {sheet.sheet_number}</Badge>}
          {sections.map((s) => (
            <Badge key={s.id} tone="ok">
              <span className="font-mono">{s.csi_number}</span> {s.title}
              <span className="text-fg-mute">
                {' '}
                · pp. {s.page_start}–{s.page_end}
              </span>
            </Badge>
          ))}
          {spanLabel && (
            <Badge tone="warn">
              <span aria-hidden className="size-1.5 rounded-full bg-accent" /> Highlighted: {spanLabel.toLowerCase()}
            </Badge>
          )}
        </div>
      </header>

      <ViewerPanes
        image={image}
        boxes={boxes}
        prevHref={prevHref}
        nextHref={nextHref}
        imageNote={imageNote}
        text={<PageText text={page.text} range={active ? [active.char_start, active.char_end] : null} q={q} method={page.method} />}
      />

      <div className="mt-4">
        <Arrives what="Chunk highlighting" milestone="M2" compact>
          Retrieval chunks will be outlined on the page, and answers will cite them, once the knowledge base is built.
        </Arrives>
      </div>
    </>
  )
}

/** The page's stored (scrubbed) text, with the cited span and any search terms marked. */
function PageText({ text, range, q, method }: { text: string; range: [number, number] | null; q: string; method: string }) {
  if (!text.trim())
    return <p className="p-4 text-sm text-fg-mute">{method === 'blank' ? 'This page is blank.' : 'No text was extracted from this page.'}</p>
  const terms = q
    .toLowerCase()
    .split(/[^a-z0-9.]+/)
    .filter((t) => t.length > 2)
  const mark = (s: string, key: string): ReactNode[] => {
    if (!terms.length) return [s]
    const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
    return s.split(re).map((part, i) =>
      i % 2 ? (
        <mark key={`${key}-${i}`} data-hl={!range && i === 1 ? '' : undefined} className="rounded-sm bg-highlight text-fg">
          {part}
        </mark>
      ) : (
        part
      ),
    )
  }
  const body = range
    ? [
        ...mark(text.slice(0, range[0]), 'a'),
        <mark key="span" data-hl="" className="rounded-sm bg-highlight text-fg ring-2 ring-accent">
          {text.slice(range[0], range[1])}
        </mark>,
        ...mark(text.slice(range[1]), 'b'),
      ]
    : mark(text, 'all')
  return (
    <pre className={cx('p-4 font-mono text-[0.78rem] leading-relaxed break-words whitespace-pre-wrap')} data-testid="page-text">
      {body}
    </pre>
  )
}

function PageNav({ pageNo, pageCount, prevHref, nextHref, jumpBase }: { pageNo: number; pageCount: number; prevHref: string | null; nextHref: string | null; jumpBase: string }) {
  const btn = 'grid h-8 min-w-8 place-items-center rounded-md border border-border px-2 text-sm hover:border-border-strong aria-disabled:pointer-events-none aria-disabled:opacity-40'
  return (
    <div className="flex items-center gap-1.5">
      <Link href={prevHref ?? '#'} aria-disabled={!prevHref} aria-label="Previous page" className={btn}>
        ←
      </Link>
      <form action={jumpBase} className="flex items-center gap-1.5 text-sm">
        <label htmlFor="jump" className="sr-only">
          Page number
        </label>
        <input id="jump" name="p" type="number" min={1} max={pageCount} defaultValue={pageNo} className="h-8 w-16 rounded-md border border-border bg-surface px-2 text-right tabular-nums" />
        <span className="text-fg-mute">of {num(pageCount)}</span>
      </form>
      <Link href={nextHref ?? '#'} aria-disabled={!nextHref} aria-label="Next page" className={btn}>
        →
      </Link>
    </div>
  )
}

function ViewerSkeleton() {
  return (
    <>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-2 h-7 w-2/3" />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-[70vh]" />
        <Skeleton className="h-[70vh]" />
      </div>
    </>
  )
}
