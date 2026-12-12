import { redirect } from 'next/navigation'
import { Suspense } from 'react'

// /viewer/<document>?p=12 → /viewer/<document>/12 (the page-number box submits here).
export default function DocumentRedirect(props: PageProps<'/p/[projectId]/viewer/[documentId]'>) {
  return (
    <Suspense>
      <Go {...props} />
    </Suspense>
  )
}

async function Go({ params, searchParams }: PageProps<'/p/[projectId]/viewer/[documentId]'>): Promise<null> {
  const [{ projectId, documentId }, sp] = await Promise.all([params, searchParams])
  const n = Number.parseInt(typeof sp.p === 'string' ? sp.p : '1', 10)
  redirect(`/p/${projectId}/viewer/${documentId}/${Number.isFinite(n) && n > 0 ? n : 1}`)
}
