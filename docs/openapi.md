# OpenAPI contract workflow

`packages/shared-types/openapi/openapi.yaml` is the single source of truth
for every request/response shape shared between `apps/backend`,
`apps/mobile`, and `apps/admin` (Phase 6 Correction C).

## Workflow

1. Change the spec first, in a PR, before or alongside the implementation
   change it describes.
2. Run `pnpm openapi:lint` locally.
3. Run `pnpm openapi:generate` to regenerate
   `packages/shared-types/src/generated/api.ts`.
4. Commit the regenerated file alongside your spec change -- CI's
   `openapi:check-stale` job fails the build if it's out of date.
5. If your change removes a path or narrows a required field, this is
   caught automatically: `pnpm openapi:breaking-check` fails the build on
   a removed path/operation or a newly-required field relative to the
   committed baseline. **If a missing baseline exists at all, the check
   fails hard** -- it does not create one for you. To deliberately accept
   the current spec as the new "no breaking changes below this line"
   baseline (either the very first time, or after a genuinely intentional
   breaking change), run `pnpm openapi:baseline:init` locally, review the
   resulting `openapi.baseline.yaml` diff carefully, and commit it in its
   own dedicated, reviewed PR -- never as a side effect of an unrelated
   change.

## Why the generated file must never be hand-edited

If someone hand-edits `src/generated/api.ts` to "fix" a type, the next
person who runs `pnpm openapi:generate` silently overwrites their fix, and
the fix is lost -- with no error, no warning. Worse, in the meantime the
spec and the generated types disagree about the actual contract, which is
exactly the kind of drift this whole workflow exists to prevent. If a
generated type looks wrong, the fix always starts in `openapi.yaml`.

## T1 scope

The T1 spec covers exactly the endpoints in the approved first vertical
slice (auth, basic profile, account-state resolution, conversations,
messages, the development conversation fixture). Endpoints for later
slices (Nearby, provider content, media, moderation, staff/admin) are
added to the spec as part of each slice's own OpenAPI-contract-first step,
matching Phase 6 Correction C's principle applied going forward.
