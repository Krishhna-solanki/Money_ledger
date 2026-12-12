# Money Ledger database setup

Phase 2 establishes the schema and read access rules. User onboarding, application write permissions and financial posting functions are introduced in later migrations.

## Apply to an empty Supabase development project

1. Open the development project in Supabase and select **SQL Editor**, then **New query**. Check that the target project is the one configured for Money Ledger and that it has no existing Money Ledger tables.
2. Paste and run the entire [schema migration](migrations/20261212000100_ledger_schema.sql).
3. In a new query, paste and run the entire [read policies migration](migrations/20261212000200_ledger_rls.sql).
4. Run this read-only query in SQL Editor. Expect `19` for both columns.

```sql
select count(*) as ledger_tables,
       count(*) filter (where c.relrowsecurity) as rls_enabled
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
  and c.relname in (
    'profiles', 'workspaces', 'workspace_members', 'workspace_invitations', 'workspace_settings',
    'customers', 'loans', 'loan_terms', 'transactions', 'payment_allocations', 'interest_accruals',
    'repayment_schedules', 'fund_allocations', 'reminders', 'notifications', 'notification_preferences',
    'push_subscriptions', 'documents', 'audit_logs'
  );
```

Use one deployment path per project. If using a linked Supabase CLI project from the start, inspect pending migrations with `supabase db push --dry-run`, then apply them with `supabase db push` instead of SQL Editor. If adopting the CLI after using SQL Editor, verify which migrations were applied and reconcile the migration history before the first push.

## Local verification

Apply both migration files in filename order to a disposable PostgreSQL environment with Supabase Auth available. Run [schema_checks.sql](tests/schema_checks.sql) as the database administrator. The script rolls back all fixtures. Checks cover RLS membership, private parent and payment rows, revocation, cross-workspace links, financial bounds and duplicate submission keys.

The checked-in [database types](../lib/supabase/database.types.ts) were generated from the migrated public schema. With a local Supabase stack running, regenerate them using `supabase gen types typescript --local --schema public` and save the output as UTF-8. Generated numeric fields describe the API representation. Financial posting and reports should calculate in PostgreSQL and return exact decimal strings where JavaScript precision matters.

[Supabase migration workflow](https://supabase.com/docs/guides/deployment/database-migrations) · [Generating TypeScript types](https://supabase.com/docs/guides/api/rest/generating-types)
