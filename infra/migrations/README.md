# Database migrations

Empty in T1 by design -- no database work happens until T3 (Phase 6 Final
Addendum, Section 2). When T3 begins, this directory will hold plain-SQL
migration files run via `node-pg-migrate`, with:

- `migration_role` (schema-altering privileges, CI/CD only) vs. `app_role`
  (no schema-altering privileges) as two separate database roles.
- A `schema_migration_ledger` table recording checksum, environment,
  executed_at, executed_by, duration, and result for every migration run.
- PostGIS types/indexes, partial unique indexes, deferred constraint
  triggers, and column-level GRANT/REVOKE statements written directly as
  SQL -- never generated through an ORM.

See `Phase3_Database_Schema_v3.md` and `Phase6_Final_Addendum.md` in `docs/`
for the full rationale.
