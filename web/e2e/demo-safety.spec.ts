import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'

// Demo-mode safety, checked from the outside (ADR-034). A signed-out visitor has the public
// (publishable) key, so these call the Supabase Data API with exactly that and nothing else:
// writes fail, spend can't be read, and no route leads to an LLM call. The database-level detail is
// in ml/tests/test_rls.py; this proves the deployed API and the app agree with it.

function env(name: string): string {
  if (process.env[name]) return process.env[name] as string
  // Locally the values live in web/.env.local (git-ignored); in CI they come from `supabase status`.
  const file = readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8')
  const line = file.split('\n').find((l) => l.startsWith(`${name}=`))
  if (!line) throw new Error(`${name} is not set`)
  return line.slice(name.length + 1).trim()
}

test.describe('signed-out demo', () => {
  // API checks, not layout: once is enough.
  test.skip(({ isMobile }) => isMobile, 'API checks run once, on the desktop project')

  const url = () => env('NEXT_PUBLIC_SUPABASE_URL')
  const headers = () => {
    const key = env('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')
    return { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
  }

  test('can read real data through the Data API', async ({ request }) => {
    const res = await request.get(`${url()}/rest/v1/projects?select=name,is_synthetic`, { headers: headers() })
    expect(res.ok()).toBe(true)
    const rows = (await res.json()) as { is_synthetic: boolean }[]
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.is_synthetic === false)).toBe(true)
  })

  for (const [table, body] of [
    ['projects', { name: 'x' }],
    ['rfis', { number: 'x', question: 'x' }],
    ['jobs', { kind: 'draft_answer' }],
    ['llm_calls', { model: 'claude-opus-5-5', purpose: 'x', status: 'completed', cost_usd: 0, reserved_usd: 0 }],
  ] as const) {
    test(`cannot write to ${table}`, async ({ request }) => {
      const res = await request.post(`${url()}/rest/v1/${table}`, { headers: headers(), data: body })
      expect(res.status(), await res.text()).toBeGreaterThanOrEqual(400)
    })
  }

  test('cannot change or delete rows', async ({ request }) => {
    const patch = await request.patch(`${url()}/rest/v1/rfis?number=neq.none`, { headers: headers(), data: { answer: 'x' } })
    const del = await request.delete(`${url()}/rest/v1/pages?page_no=gt.0`, { headers: headers() })
    expect(patch.status()).toBeGreaterThanOrEqual(400)
    expect(del.status()).toBeGreaterThanOrEqual(400)
  })

  for (const view of ['llm_calls', 'llm_spend_monthly', 'jobs']) {
    test(`cannot read ${view}`, async ({ request }) => {
      const res = await request.get(`${url()}/rest/v1/${view}?select=*`, { headers: headers() })
      // Either refused outright or filtered to nothing by RLS; never a row.
      if (res.ok()) expect(await res.json()).toEqual([])
      else expect(res.status()).toBeGreaterThanOrEqual(400)
    })
  }

  test('cannot run the job queue functions', async ({ request }) => {
    const claim = await request.post(`${url()}/rest/v1/rpc/claim_job`, { headers: headers(), data: { p_worker: 'x', p_kinds: null } })
    const finish = await request.post(`${url()}/rest/v1/rpc/finish_job`, { headers: headers(), data: { p_id: 1, p_error: null } })
    expect(claim.status()).toBeGreaterThanOrEqual(400)
    expect(finish.status()).toBeGreaterThanOrEqual(400)
  })

  test('the app exposes no route that could call an LLM', async ({ request }) => {
    // The one API route is read-only search; it refuses anything but GET.
    expect((await request.post('/api/search', { data: { q: 'x' } })).status()).toBe(405)
    // No LLM SDK or key anywhere in the app.
    const pkg = JSON.parse(readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'))
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })
    expect(deps.filter((d) => /anthropic|openai|langchain|@ai-sdk|^ai$/.test(d))).toEqual([])
    const example = readFileSync(path.join(__dirname, '..', '.env.example'), 'utf8')
    expect(example).not.toMatch(/ANTHROPIC|OPENAI/)
  })
})
