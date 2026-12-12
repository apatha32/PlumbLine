import 'server-only'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { supabase } from '@/lib/supabase/server'

export type Scope = 'real' | 'synthetic' | 'all'
export type Viewer = { email: string | null; member: boolean; scope: Scope }

/**
 * Who is looking, once per request. Anyone not signed in is the public demo: real data only, no spend.
 * Members (invited by hand, ADR-034) may switch the data scope; everyone else is held to real data,
 * and RLS enforces the same thing underneath.
 */
export const getViewer = cache(async (): Promise<Viewer> => {
  const db = await supabase()
  const [{ data: claims }, store] = await Promise.all([db.auth.getClaims(), cookies()])
  const email = (claims?.claims?.email as string | undefined) ?? null
  const member = email ? Boolean((await db.rpc('viewer_is_member')).data) : false
  const asked = store.get('scope')?.value
  const scope: Scope = member && (asked === 'synthetic' || asked === 'all') ? asked : 'real'
  return { email, member, scope }
})
