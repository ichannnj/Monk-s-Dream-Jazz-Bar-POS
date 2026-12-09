# Resources

- **Architecture Decision Record:** `docs/adr/0002-shadow-auth-users-and-override-tokens.md`
- **Database Migration:** `supabase/migrations/20261209000002_override_approval_tokens_and_restricted_rpcs.sql`
- **Edge Function:** `supabase/functions/auth-gateway/index.ts` (`override-verify`)
- **PostgreSQL `SECURITY DEFINER` Documentation:** https://www.postgresql.org/docs/current/sql-createfunction.html
- **OWASP Cheat Sheet — Transaction Authorization:** https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html
