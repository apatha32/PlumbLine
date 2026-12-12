import { NextResponse, type NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const db = await supabase()
  await db.auth.signOut()
  const res = NextResponse.redirect(new URL('/', request.url), { status: 303 })
  res.cookies.delete('scope')
  return res
}
