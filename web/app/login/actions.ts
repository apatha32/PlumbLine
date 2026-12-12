'use server'

import { headers } from 'next/headers'
import { supabase } from '@/lib/supabase/server'

export type LoginState = { status: 'idle' | 'sent' | 'error'; message?: string; email?: string }

/**
 * Send a magic link. Sign-ups are off (ADR-034): a link only goes to an invited member, and the
 * answer is the same either way so the form can't be used to test which emails have accounts.
 */
export async function sendLink(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: 'error', message: 'Enter a valid email address.', email }
  const h = await headers()
  const origin = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('x-forwarded-host') ?? h.get('host')}`
  const db = await supabase()
  const { error } = await db.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${origin}/auth/callback` },
  })
  // "Signups not allowed" means no account: answer as if sent.
  if (error && !/signups? not allowed|not found/i.test(error.message)) {
    console.error('sign-in link failed', error.code ?? error.status) // the code only, never the email
    return { status: 'error', message: 'Could not send the link. Try again in a minute.', email }
  }
  return { status: 'sent' }
}
