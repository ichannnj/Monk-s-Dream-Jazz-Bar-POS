# 0003 — Mission Shift to Issue #56 (Strict PostgreSQL RLS, Storage Lockdown & Server RBAC)

- **Date:** 2026-12-09
- **Context:** Completed Issue #54 (atomic override tokens) and Issue #55 (paired station credentials & headless surface isolation).
- **New Mission:** Master how Issue #56 enforces the RBAC matrix at the PostgreSQL, Storage, and RPC layers.
- **ZPD Target:** Moving from client/station authentication to server-side authorization (`auth.jwt() -> 'app_metadata' ->> 'pos_role'`), Storage bucket lockdown, and PostgREST column projection hygiene.
