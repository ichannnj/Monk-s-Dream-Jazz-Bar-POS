# Edge-Function Auth Gateway Issuing Supabase JWTs

Status: accepted

## Context

The POS originally omitted Supabase Auth (`auth.users`) so floor staff could log in on shared tablets in under a second using only a Username and 4-digit Staff Login PIN. Without server-issued JWTs, every client runs on the public `anon` role and relies on permissive `USING (true)` RLS policies, leaving `public.users` hashes, financial records, and privileged RPCs exposed to anyone holding the public `anon` key.

## Decision

We will introduce a Supabase Edge Function auth gateway that verifies credentials (`Username + Staff Login PIN` for Operational Staff, `Username/Email + Password` for Back-Office Accounts) and Station Credentials, enforces sliding-window rate limiting, and issues real server-signed Supabase JWTs (`authenticated` role with bound user/station claims) so PostgreSQL RLS, Realtime, Storage, and RPCs can enforce server-side authorization and revoke `anon` access.

## Considered Options

- **Standard GoTrue Email/Password Login Only**: Rejected for Operational Staff because email magic links or long passwords slow down high-turnover shared-tablet handoffs on the bar floor.
- **Database-Only Opaque Session Tokens (`anon` Transport)**: Rejected because PostgREST, Supabase Storage buckets, and Realtime CDC policies cannot natively authorize custom opaque tokens without JWT claims (`auth.uid()` / `auth.jwt()`).

## Consequences

- `supabase/functions/` becomes a required deployment artifact alongside SQL migrations for both local Docker Supabase and cloud environments.
- Every browser, Electron, and Android APK terminal receives a standard refreshable Supabase session, allowing strict `authenticated`-only RLS and caller role validation inside PostgreSQL functions.
