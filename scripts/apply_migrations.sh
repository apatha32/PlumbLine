#!/usr/bin/env bash
# Apply supabase/migrations/*.sql in order, then the seed, to the database at $1 (or $DATABASE_URL).
# Intended for disposable databases (CI, local tests). For Supabase itself use `supabase db push`.
set -euo pipefail
url="${1:-${DATABASE_URL:?pass a database URL or set DATABASE_URL}}"
root="$(cd "$(dirname "$0")/.." && pwd)"
# On plain Postgres, add the Supabase pieces the migrations expect (roles, auth.jwt(), storage.buckets).
if [ "$(psql "$url" -tAq -c "select to_regclass('auth.users') is null")" = "t" ]; then
  echo "applying supabase_shim.sql (plain Postgres)"
  psql "$url" -v ON_ERROR_STOP=1 -q -f "$root/scripts/supabase_shim.sql"
fi
for f in "$root"/supabase/migrations/*.sql; do
  echo "applying $(basename "$f")"
  psql "$url" -v ON_ERROR_STOP=1 -q -f "$f"
done
echo "applying seed.sql"
psql "$url" -v ON_ERROR_STOP=1 -q -f "$root/supabase/seed.sql"
