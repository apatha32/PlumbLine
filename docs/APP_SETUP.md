# Product app setup

How to run the product app (`web/`, ADR-033) locally, and the exact steps to stand up hosted Supabase and
a Vercel preview. **Keys never go in the repo.** The root `.gitignore` ignores `.env` and `.env.*`
(including `web/.env.local`); only `web/.env.example` is committed, with no values.

| Key | Where it may live | Never |
| --- | --- | --- |
| Publishable key (`sb_publishable_…`) | `web/.env.local`, Vercel env vars | The repo |
| Secret / service role key | Your shell, for the one-off upload in step 6 | The app, Vercel, the repo |
| Database password | Your shell, for steps 4-6 | The app, Vercel, the repo |

## Local (what CI runs)

Needs Docker, Node 22, `uv`, and the Supabase CLI 2.121.

```sh
supabase start                      # Postgres, Auth, Storage, Mailpit; applies supabase/migrations
supabase status                     # prints the local URL and the publishable key
cp web/.env.example web/.env.local  # paste NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from `supabase status`
```

Data:
- **Test fixture only** (what CI uses):
  `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f web/e2e/fixture.sql`
- **Real M1 data:** run the M1 ingest with
  `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres`. Then render and upload the
  page images. The raw PDFs must be in `data/raw/`, which is local only.

  ```sh
  export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
  uv run python -m plumbline.data.page_images render data/manifests/wa_state_parks.json
  SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=<from supabase status> \
    uv run python -m plumbline.data.page_images upload
  ```

Run the app:

```sh
cd web && npm ci && npm run dev     # http://localhost:3000
npm run e2e                         # Playwright smoke tests (builds are tested with `npm run build && npm run start`)
```

A local member (to see synthetic rows and spend):

```sh
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres \
  -c "insert into private.members (email) values ('you@example.com')"
```

Then invite the same email through the Auth admin API. Studio is turned off in `supabase/config.toml`.

```sh
curl -X POST http://127.0.0.1:54321/auth/v1/invite -H "Content-Type: application/json" \
  -H "apikey: <secret key>" -H "Authorization: Bearer <secret key>" -d '{"email":"you@example.com"}'
```

Sign in at http://localhost:3000/login. The magic link arrives in Mailpit at http://127.0.0.1:54324.

## Hosted Supabase (not done yet: needs your approval)

The free plan is enough:
- the database is about 22 MB of the 500 MB allowed
- the page images are 362 MB of the 1 GB allowed (ADR-035)

1. **Create a project** at supabase.com: free plan, region near you. Keep the database password in your
   password manager.
2. **Auth settings:**
   - Authentication → Sign In / Providers: turn **off** "Allow new users to sign up" (ADR-034). Keep
     Email enabled.
   - Authentication → URL Configuration:
     - Site URL: the Vercel URL from step 9 (until then, `http://localhost:3000`)
     - Redirect URLs: `http://localhost:3000/auth/callback`, then the Vercel URL plus `/auth/callback`
3. **Schema:**
   ```sh
   supabase link --project-ref <project-ref>   # asks for the database password
   supabase db push                            # applies supabase/migrations, including the Storage bucket
   ```
4. **Data:** copy the public tables from your local stack. The data is already cleaned, scrubbed and
   rendered, so nothing is re-processed.
   ```sh
   pg_dump --data-only --schema=public \
     postgresql://postgres:postgres@127.0.0.1:54322/postgres > /tmp/plumbline-data.sql
   psql "<session pooler connection string from Connect → Session pooler>" -f /tmp/plumbline-data.sql
   rm /tmp/plumbline-data.sql
   ```
5. **Check the demo view.** As `anon`, only real projects come back:
   ```sh
   curl -s "https://<project-ref>.supabase.co/rest/v1/projects?select=name,is_synthetic" \
     -H "apikey: <publishable key>"
   ```
   Every row must show `"is_synthetic":false`.
6. **Page images:**
   ```sh
   DATABASE_URL="<session pooler connection string>" \
   SUPABASE_URL=https://<project-ref>.supabase.co \
   SUPABASE_SERVICE_ROLE_KEY=<secret key, from Project Settings → API Keys> \
     uv run python -m plumbline.data.page_images upload
   ```
   Run it from your shell, then close the shell. The secret key is not saved anywhere.
7. **Members:** in the SQL editor:
   ```sql
   insert into private.members (email) values ('<your email>');
   ```
   Then go to Authentication → Users → **Invite user** with the same email. Invites work while sign-ups
   are off.
8. **Email limits:** the built-in email sender allows only a few emails an hour. That is enough for one
   member. Add custom SMTP only if more people sign in.

## Vercel preview (not done yet: needs your approval)

9. Import the GitHub repo in Vercel (Hobby plan):
   - **Root Directory:** `web`
   - **Include files outside the root directory in the Build Step:** on. The app imports `../design`,
     `../docs` and `../site/public/data`.
   - **Environment variables** (Preview and Production):

     | Name | Value |
     | --- | --- |
     | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
     | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the publishable key |
     | `PLUMBLINE_LLM_BUDGET_USD` | `20` |

   Nothing else: no secret key, no database URL.
10. Deploy a preview. Add its URL plus `/auth/callback` to the Supabase redirect URLs (step 2). Then open
    the preview signed out: it must show the "Public demo" banner, real projects only, and no spend.
