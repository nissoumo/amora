#!/usr/bin/env bash
# Lokaler Supabase-kompatibler Teststapel ohne Docker: echtes Postgres, PostgREST und GoTrue.
# Braucht PGRST_BIN und GOTRUE_DIR (Release-Binaries). Nicht enthalten: Realtime und Storage.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; RUN="${OURA_RUN:-/tmp/oura-stack}"; PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
PGRST_BIN="${PGRST_BIN:-$ROOT/../tools/pgrst/postgrest}"; GOTRUE_DIR="${GOTRUE_DIR:-$ROOT/../tools/auth}"
export JWT_SECRET="local-test-secret-with-at-least-32-characters"
AS=""; if [ "$(id -u)" = 0 ]; then AS="runuser -u postgres --"; fi
stop(){ for f in "$RUN"/*.pid; do [ -f "$f" ] && kill "$(cat "$f")" 2>/dev/null || true; rm -f "$f"; done; [ -d "$RUN/pg" ] && $AS "$PGBIN/pg_ctl" -D "$RUN/pg" -m immediate stop >/dev/null 2>&1 || true; }
[ "${1:-start}" = stop ] && { stop; exit 0; }
stop; rm -rf "$RUN"; mkdir -p "$RUN"; [ -n "$AS" ] && chown postgres "$RUN"
$AS "$PGBIN/initdb" -D "$RUN/pg" -U postgres --auth=trust >/dev/null
$AS "$PGBIN/pg_ctl" -D "$RUN/pg" -o "-p 54329 -k /tmp -c listen_addresses=127.0.0.1" -w -l "$RUN/pg.log" start >/dev/null
DB="postgres://postgres@127.0.0.1:54329/postgres"
psql -q "$DB" -v ON_ERROR_STOP=1 <<SQL
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create role authenticator login noinherit; grant anon, authenticated, service_role to authenticator;
create role supabase_auth_admin login createrole; create schema auth authorization supabase_auth_admin; grant all on database postgres to supabase_auth_admin;
alter role supabase_auth_admin set search_path = auth; grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
SQL
export GOTRUE_DB_DRIVER=postgres DATABASE_URL="postgres://supabase_auth_admin@127.0.0.1:54329/postgres?search_path=auth" GOTRUE_JWT_SECRET="$JWT_SECRET" \
 GOTRUE_JWT_EXP=3600 GOTRUE_JWT_AUD=authenticated GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated GOTRUE_JWT_ADMIN_ROLES=service_role \
 GOTRUE_SITE_URL=http://localhost:3000 API_EXTERNAL_URL=http://127.0.0.1:54321/auth/v1 GOTRUE_API_HOST=127.0.0.1 PORT=54322 \
 GOTRUE_DISABLE_SIGNUP=true GOTRUE_EXTERNAL_EMAIL_ENABLED=true GOTRUE_MAILER_AUTOCONFIRM=true GOTRUE_LOG_LEVEL=warn GOTRUE_RATE_LIMIT_TOKEN_REFRESH=3000
(cd "$GOTRUE_DIR" && ./auth migrate >"$RUN/auth-migrate.log" 2>&1)
psql -q "$DB" -v ON_ERROR_STOP=1 -c "create or replace function auth.uid() returns uuid language sql stable as \$\$ select nullif(current_setting('request.jwt.claims',true)::json->>'sub','')::uuid \$\$; grant execute on function auth.uid() to public;"
for f in "$ROOT"/supabase/migrations/*.sql; do psql -q "$DB" -v ON_ERROR_STOP=1 -1 -f "$f"; done
cd "$GOTRUE_DIR"; setsid nohup ./auth serve >"$RUN/auth.log" 2>&1 & echo $! >"$RUN/auth.pid"
PGRST_DB_URI="postgres://authenticator@127.0.0.1:54329/postgres" PGRST_DB_SCHEMAS=public PGRST_DB_ANON_ROLE=anon PGRST_JWT_SECRET="$JWT_SECRET" PGRST_SERVER_PORT=54323 setsid nohup "$PGRST_BIN" >"$RUN/rest.log" 2>&1 & echo $! >"$RUN/rest.pid"
cd "$ROOT"; setsid nohup node scripts/local/gateway.mjs >"$RUN/gw.log" 2>&1 & echo $! >"$RUN/gw.pid"
for i in $(seq 40); do curl -sf http://127.0.0.1:54321/auth/v1/health >/dev/null 2>&1 && curl -sf http://127.0.0.1:54321/rest/v1/ >/dev/null 2>&1 && break; sleep .25; done
echo "bereit: http://127.0.0.1:54321"
