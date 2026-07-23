# Local Services App -- Monorepo

A Telegram-style local-services discovery and messaging app. This
repository implements the specification built up across Phases 0-6
(product vision through implementation planning); see `docs/` for the full
phase-by-phase history, which remains the authoritative source of truth
whenever this README and the code disagree.

**Status: T1 (Repository & CI Scaffolding) — see `docs/t1-completion-report.md`.**

## Prerequisites

- Node.js `20.16.0` (see `.nvmrc` -- use `nvm use` or equivalent)
- pnpm `>=9.0.0` (`corepack enable && corepack prepare pnpm@9.9.0 --activate`, or `npm install -g pnpm@9.9.0`)
- Git

## Install

```sh
git clone <repo-url>
cd <repo>
pnpm install
```

## Development commands

```sh
pnpm dev          # runs every app's dev command in parallel (Turborepo)
pnpm build        # builds every app/package
pnpm lint         # lints every app/package
pnpm typecheck    # typechecks every app/package
pnpm test         # runs every app/package's test suite
pnpm format       # checks Prettier formatting (pnpm format:write to fix)
```

Per-app, e.g.:

```sh
pnpm --filter @app/backend start:dev
pnpm --filter @app/mobile ios     # requires the native ios/ project -- see apps/mobile/ios/README.md
pnpm --filter @app/admin dev
```

## OpenAPI contract

```sh
pnpm openapi:lint            # structural lint of packages/shared-types/openapi/openapi.yaml
pnpm openapi:generate        # regenerates packages/shared-types/src/generated/api.ts -- NEVER hand-edit that file
pnpm openapi:check-stale     # CI check: fails if committed generated types don't match the current spec
pnpm openapi:breaking-check  # CI check: fails on a removed path relative to the committed baseline
```

See `docs/openapi.md` for the full contract workflow.

## Error reporting

Never import a vendor SDK (e.g., `@sentry/*`) directly in application code.
Use the `ErrorReporter` interface from `@app/shared-types`. See
`docs/error-reporting.md` for why, and how the privacy scrubbing works.

## What T1 intentionally does not implement

No database, no Redis/BullMQ, no real authentication, no messaging
business logic, no media upload, no Nearby/provider features, no staff
authentication, no moderation features, no OAuth implementation (the
routes are documented in the OpenAPI contract but return `501` outside
`development`), and no functional admin screens. See
`docs/t1-completion-report.md` for the complete, verified list of what
T1 does and does not include.

## Repository structure

```
apps/
  mobile/    -- React Native app (iOS + Android)
  backend/   -- NestJS API
  admin/     -- Next.js staff dashboard (empty scaffold in T1)
packages/
  shared-types/   -- OpenAPI contract + generated types + ErrorReporter
  shared-config/  -- shared ESLint / TypeScript / Jest base configs
  ui-mobile/      -- reusable RN components (empty in T1)
  ui-admin/       -- reusable admin components (empty in T1)
infra/
  migrations/ -- SQL migrations (starts T3)
  docker/     -- local dev infra (starts T2)
scripts/      -- OpenAPI tooling, seed scripts (seed starts T2)
docs/         -- the full phase-by-phase specification + this repo's own docs
```

## Dependency management

Shared build/test tooling (`typescript`, `jest`, `ts-jest`, `@types/jest`,
`@types/node`) is declared **once**, as a root `devDependency` -- not
duplicated in every app/package's own `package.json`. This relies on pnpm
workspaces' standard behavior: when a script is run via `pnpm --filter
<pkg> run <script>` (or through Turborepo, which uses the same mechanism),
the `PATH` used to resolve binaries like `tsc`/`jest` includes the
workspace root's `node_modules/.bin` in addition to the package's own --
so a leaf package never needs its own copy of a tool it doesn't configure
differently. Runtime dependencies (`react`, `react-native`, `@nestjs/*`,
`next`, etc.) stay declared in the specific app that actually imports them,
never hoisted, since those genuinely differ per app.

## Adding a new package

1. `mkdir packages/<name> && cd packages/<name>`
2. Add a `package.json` with `"name": "@app/<name>"` and a `tsconfig.json`
   extending `../shared-config/typescript/base.json`.
3. Add it to any app's `package.json` `devDependencies`/`dependencies` as
   `"@app/<name>": "workspace:*"`.
4. Run `pnpm install` to link the workspace.

## Environment variables

Copy each app's `.env.example` to `.env.local` and fill in local values.
`.env.example` files contain placeholders only -- never commit a real
`.env`/`.env.local` (enforced by `.gitignore`). Production/staging secrets
are managed through the environment's secret store, never the repository,
per Phase 6, Section 2.
