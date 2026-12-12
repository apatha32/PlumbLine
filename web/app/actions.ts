'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import type { Scope } from '@/lib/viewer'

/** Remember the data scope. The viewer helper still holds non-members to real data, and RLS beneath it. */
export async function setScope(scope: Scope) {
  if (!['real', 'synthetic', 'all'].includes(scope)) return
  const store = await cookies()
  store.set('scope', scope, { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 })
  // Every route shows scoped data, so clear prefetched pages too.
  revalidatePath('/', 'layout')
}
