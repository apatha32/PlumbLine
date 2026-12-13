# Next session

Handoff written 2026-12-12.

## What was pushed

10 commits to `main`, from `903bbbb` to `55b89e3`:

| Commit | What |
| --- | --- |
| `8f949f6` | ADR-030 to 032 for the Build Dashboard (snapshots, placement, charts) |
| `4f4c80e` | Shared design tokens (`design/tokens.css`) for the site and the app |
| `fd993de` | App read model: RLS, members-only synthetic data and spend, read-only roles (ADR-034) |
| `4344938` | Redacted page images and highlight spans, fail-closed (ADR-035) |
| `5e49c7c` | Product app shell in `web/` and the CI web job (ADR-033) |
| `6d2897e` | Launch page "Product app — in development"; M6 in progress |
| `43daa53` | App restyled after the launch page; Sign in link hidden until hosting |
| `3a834f4` | Demo-mode safety tests: no writes, no spend, no route to an LLM call |
| `3927b90` | Dashboard snapshots re-exported |
| `55b89e3` | CI fix: generate Next.js route types before the type check |

Nothing is hosted: no Supabase project, no Vercel and no sign-in changes. The Live Demo button still
says "Coming Soon" (`site/src/content.ts`, `demoUrl: null`).

## CI and Pages

- **CI green on `55b89e3`.**
  - python job: lint, types, 139 tests, dashboard snapshot check
  - web job: typecheck, lint, generated-types check, build, and 24 Playwright tests passed (12 are
    desktop-only checks, skipped on mobile by design). It runs against a throwaway local Supabase with
    the labelled test fixture.
- The first push failed the web type check (`PageProps` comes from `next typegen`). It was fixed in a
  new commit; no force-push.
- **GitHub Pages redeployed** from `3927b90` (snapshots `3a834f4`).
  - The live strip shows "Product app — in development".
  - The dashboard shows M6 in progress, with M2 next.

## Local state

All local services are stopped. Local Supabase kept its data volume, so `supabase start` brings back the
M1 data, the page images and the local member `pm@example.com`. Rendered images are in
`data/derived/page_images/` (git-ignored). To run the app again, see the Local section of
[APP_SETUP.md](APP_SETUP.md).

## Next steps, in order

1. **Hosted Supabase.** [APP_SETUP.md](APP_SETUP.md) steps 1-8: create the project, turn sign-ups off,
   `supabase db push`, copy the data, check the anon view, upload the page images, add yourself as a
   member.
2. **Sign-in.** Put the Sign in link back in `web/components/Topbar.tsx`; it was removed in `43daa53`.
   `/login` and the callback are unchanged. Then test a magic link against the hosted project.
3. **Vercel.** APP_SETUP.md steps 9-10:
   - root `web`, with files outside the root included
   - three env vars, no secrets
   - preview deploy
   - add the preview URL to the Supabase redirect URLs
   - check the signed-out view

   Then set `demoUrl` in `site/src/content.ts`, so the Live Demo button turns on, and re-export the
   snapshots.
4. **M2, knowledge base.** Embeddings plus BM25 hybrid retrieval behind the existing search interface
   (`search_kb` / `/api/search`). Chunk spans go in `page_spans` with kind `chunk`. ADR-024 and ADR-027
   are reserved for it.

Each hosting step adds a service: confirm before creating accounts or projects.
