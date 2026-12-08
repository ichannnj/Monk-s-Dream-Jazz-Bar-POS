# Shadow `auth.users` Identities and Single-Use Override Tokens

Status: accepted

## Context

The POS uses custom Edge-authenticated sessions (`ADR-0001`) and also requires mid-shift supervisor approval (**Manager Override PIN**) on a floor terminal currently signed in as a waiter or cashier. Modern Supabase projects increasingly prefer asymmetric JWT signing keys over static shared `JWT_SECRET` signing, and verifying a Manager Override PIN only before calling a separate action RPC allows a modified client to bypass supervisor approval.

## Decision

1. Each active credentialed account and paired station maps to a server-managed shadow `auth.users` record via the Edge Auth Gateway, issuing standard refreshable Supabase sessions (`auth.uid()` + JWT `app_metadata` role claims) rather than hand-signing custom HS256 JWTs.
2. Manager Override verification requires identifying the approving Admin alongside their Manager Override PIN and mints a short-lived (60s), single-use **Override Approval Token** bound to the requesting staff session and target action, which restricted PostgreSQL RPCs (`cancel_order_item_with_restoral`, operating-mode switch) must consume atomically.

## Considered Options

- **Hand-Signed Custom HS256 JWTs Without `auth.users`**: Rejected because Supabase native `refreshSession()` fails without a GoTrue identity and asymmetric JWKS rotation on Supabase Cloud breaks raw secret signing.
- **Stateless Boolean PIN Check in Separate RPC**: Rejected because client code can invoke the downstream mutation RPC directly without having completed the PIN check.

## Consequences

- Floor tablets survive browser refreshes and brief Wi-Fi drops cleanly using standard Supabase token refresh, while expired sessions block offline queue drain until re-authentication.
- All post-prep voids and operating mode switches require active server connectivity (hardcoded `'9999'` offline bypass is permanently removed) and produce unambiguous manager attribution in audit logs.
