# Mission

Understand how **Issue #56 (Strict PostgreSQL RLS, Storage Lockdown & Server RBAC Enforcement)** locks down database tables, Storage buckets, and privileged RPCs in Monk's Dream Jazz Bar POS—specifically JWT `app_metadata` role helpers (`is_pos_admin()`, `is_pos_accountant()`, `is_pos_floor()`, etc.), dropping permissive `anon` policies, restricting `storage.objects`, revoking `anon` `EXECUTE` on privileged RPCs, and removing `select('*')` on `users`.
