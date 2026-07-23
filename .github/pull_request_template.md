## What does this change do?

<!-- Brief description -->

## Scope confirmation (required)

- [ ] This work stays within the approved task scope (cite the Phase 6 task number, e.g. "T4").
- [ ] No secrets or sensitive test data were added anywhere in this diff.
- [ ] Any API-contract change was made in `packages/shared-types/openapi/openapi.yaml` and reviewed for breaking changes.
- [ ] Generated files (`packages/shared-types/src/generated/**`) are current (`pnpm openapi:generate` was run and committed).
- [ ] Tests were added or updated for this change.
- [ ] Privacy and logging implications were considered -- no message content, tokens, raw coordinates, reporter identity, or other private-classified fields (see `docs/error-reporting.md`) are logged, sent to the error tracker, or included in analytics as a result of this change.

## Migration checklist (only if this PR includes a database migration)

- [ ] The migration includes a rollback, or an explicit written justification for why it's irreversible.
- [ ] Triggers/constraints introduced by this migration have a corresponding integration test.
- [ ] Any restricted-column privilege change has a corresponding permission test.
- [ ] This was run against staging before requesting a production migration window.

## How was this tested?

<!-- Commands run, environments used -->
