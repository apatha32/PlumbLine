import type { NextRequest } from 'next/server'
import { isUuid, search } from '@/lib/data'

// Cmd+K. Reads as the visitor through RLS, so the demo can only ever find real rows.
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 200)
  const project = request.nextUrl.searchParams.get('project')
  const hits = await search(q, project && isUuid(project) ? project : null)
  return Response.json({ hits }, { headers: { 'Cache-Control': 'private, no-store' } })
}
