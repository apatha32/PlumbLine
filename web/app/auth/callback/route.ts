import { NextResponse, type NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase/server'

/** The magic link lands here: swap the one-time code for a session cookie, then go home. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const home = new URL('/', request.url)
  if (code) {
    const db = await supabase()
    const { error } = await db.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(home)
  }
  return NextResponse.redirect(new URL('/login?error=link', request.url))
}
