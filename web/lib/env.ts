// Public configuration. The publishable key is meant to be public: RLS decides what it can read
// (ADR-034). The service role key never comes near this app.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ''
export const configured = Boolean(SUPABASE_URL && SUPABASE_KEY)

/** Public URL of a redacted page image in Storage (ADR-035). */
export const pageImageUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/page-images/${path}`

export const LLM_BUDGET_USD = Number(process.env.PLUMBLINE_LLM_BUDGET_USD ?? 20)
