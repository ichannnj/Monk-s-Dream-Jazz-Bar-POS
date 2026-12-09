# 0001 — Atomic Manager Override Approval Tokens

- **Date:** 2026-12-09
- **Topic:** Issue #54 — Eliminating client-side Manager Override bypasses
- **Key Insight:** A separate boolean PIN check (`verify_manager_override_pin` -> `true`) can be bypassed by calling the downstream RPC directly. Binding a 60s, single-use SHA-256 token to `(manager_id, staff_user_id, action)` and consuming it atomically inside `SECURITY DEFINER` RPCs closes the gap.
