# T1 Verification Report — Version 2 (Post-Hardening)

**T1 remains NOT APPROVED.** This report documents a real hardening pass performed by inspection and isolated execution (no network access was available — re-confirmed directly, see Section 0), lists every defect found and fixed, states exactly how each fix was verified, and provides the precise runbook a human needs to complete the network-dependent checks. No criterion below is marked PASS unless it was actually executed and observed to succeed in this session.

---

## 0. Exact environment used

- OS: Linux (sandboxed container), no GUI, no macOS/Android toolchain available.
- Node: v22.22.2 (repo targets 20.16.0 via `.nvmrc` — this session's Node is newer, not the pinned version; a real install should use the pinned 20.16.0).
- npm: 10.9.7. pnpm: **not installed** (attempted `npm install -g pnpm@9.9.0` → HTTP 403; attempted `corepack prepare pnpm@9.9.0 --activate` → failed, no network).
- Network: re-tested directly before this hardening pass — `curl` to `registry.npmjs.org` and `github.com` both returned `403` from the egress proxy; no DNS/ping tooling even available. **Confirmed: no network access in this tool, full stop.**
- TypeScript compiler: globally available (`v6.0.3` via a pre-existing global install unrelated to this repo) — this is what made isolated `tsc` verification possible throughout this session.
- Python 3 with `pyyaml`: available — used for JSON/YAML structural validation and for simulating script logic that needs `js-yaml` (not installed).

**What this means concretely:** I could inspect, edit, and prove correctness of *logic* (TypeScript type-checking of individual files, compiled-and-executed JavaScript, JSON/YAML structural validity, manual regex/config tracing). I could not run `pnpm install`, a real `jest` run, a real Turborepo build, a real GitHub Actions run, or anything requiring Android SDK/Xcode. Per your explicit instruction, I have not fabricated a lockfile, generated OpenAPI output, CI result, dependency audit, or build result to paper over this.

---

## 1. Defects found and fixed this session

| # | Defect | Where | Fix |
|---|---|---|---|
| 1 | **ESLint dependency name mismatch.** `eslint/base.js` called `require('@eslint/js')` and `require('typescript-eslint')`, but `shared-config/package.json` declared `@typescript-eslint/eslint-plugin`/`@typescript-eslint/parser` instead — neither of which is the package actually required. This would have failed immediately on the first `eslint` invocation. | `packages/shared-config/package.json` | Corrected to declare `@eslint/js` and `typescript-eslint` (the exact packages `base.js` requires); removed the mismatched, unused packages and an unused `eslint-plugin-import`. |
| 2 | **No ESLint config file existed anywhere.** Five packages/apps (`apps/backend`, `apps/mobile`, `apps/admin`, `packages/ui-mobile`, `packages/ui-admin`) had a `"lint": "eslint <dir>"` script but zero `eslint.config.js` — under ESLint 9's flat-config-only model, this fails outright with "no config found," not a silent success. | 5 apps/packages | Added a real `eslint.config.js` to each, importing and spreading the shared base. Also added a `lint` script + config to `packages/shared-types`, which had real source code (the ErrorReporter module) but no lint step at all. |
| 3 | **`packages/shared-types` had no Jest config.** `"test": "jest"` with zero config file means Jest's default config applies, which does **not** know how to transform `.ts` files — `scrub.test.ts` would fail to even parse, not just fail assertions. | `packages/shared-types` | Added `jest.config.js` extending the shared base (ts-jest preset), matching the pattern already used correctly in `apps/backend`. |
| 4 | **Duplicated tooling dependencies across 7 files.** `typescript`, `jest`, `ts-jest`, `@types/jest`, `@types/node` were each independently pinned in multiple leaf `package.json` files, risking silent version drift between packages. | root + 7 leaf packages | Hoisted to root `devDependencies` (single source of truth); removed from every leaf package. This relies on pnpm workspaces' standard `PATH` behavior (documented in the updated README) — a leaf package running its script via `pnpm --filter`/Turborepo resolves root-level binaries without its own copy. **This mechanism is standard, well-documented pnpm behavior, but was not executed end-to-end here (no `pnpm install`) — flagged in Section 6's runbook as the first thing to confirm.** |
| 5 | **`breaking-change-check.js` silently created a missing baseline during an ordinary run.** This is exactly the failure mode you flagged: a script that "automatically creates a missing baseline during CI" does not provide real breaking-change protection. | `scripts/openapi/breaking-change-check.js` | Rewritten so a missing baseline is a **hard failure** unless the script is explicitly invoked with `--init` (a new, separate, human-run command: `pnpm openapi:baseline:init`). CI's `openapi` job now runs the check *without* `--init` and is documented as **expected to fail until a human deliberately creates and commits the baseline in its own reviewed PR.** Also added detection for a newly-*required* request field on an existing path/operation (narrowing, not just outright removal), which the original version didn't check at all. |
| 6 | **CI's dependency audit was non-blocking (`\|\| true`) with no documented severity policy** — described as mandatory but structurally couldn't fail the build. | `.github/workflows/ci.yml` | Replaced with `pnpm audit --audit-level=critical`, no `continue-on-error`/`\|\| true` anywhere in that step. Documented an explicit, time-boxed exception (high-severity findings temporarily tolerated given T1's minimal real dependency surface, to be revisited before T3) rather than leaving severity policy undefined. |
| 7 | **No workflow-level `permissions` block** (defaults to broad `write` access on some GitHub configurations). | `.github/workflows/ci.yml` | Added `permissions: contents: read` at the top level — least privilege, since no T1 job writes to the repo, deploys, or publishes anything. |
| 8 | **Third-party Actions pinned to floating tags, not immutable SHAs.** | `.github/workflows/ci.yml` | **Not fully fixable in this session** — pinning to a real commit SHA requires looking up that SHA from the action's actual GitHub repository, which requires network access I don't have. Documented explicitly as a tracked, required follow-up with a clear comment in the workflow file itself (not silently left unpinned with no note), and flagged again in Section 6. |
| 9 | **Malformed `CODEOWNERS`.** The file contained a bare `* ` line with no owner — not valid CODEOWNERS syntax (a pattern line requires at least one owner). | `CODEOWNERS` | Replaced with a comment-only file (valid — CODEOWNERS is fully optional) stating no real ownership has been assigned yet, rather than inventing a plausible-looking but fake owner. |
| 10 | **`ErrorReporter.captureMessage`/`addSafeBreadcrumb` accepted arbitrary strings.** This was flagged directly in your review and is a real design weakness: a free-text parameter is exactly the kind of escape hatch a future call site could misuse to smuggle through user content. | `packages/shared-types/src/error-reporting/types.ts` and both implementations | Narrowed both to a fixed enum (`SafeMessageCode`, `SafeBreadcrumbCode`) plus a structured, non-content `SafeMessageParams` type for `captureMessage`. No free-form string parameter remains anywhere on the interface. |

---

## 2. How each fix was verified (real execution, not reasoning)

- **Fix #1/#2 (ESLint):** confirmed by inspection that `base.js`'s two `require()` calls now match `shared-config/package.json`'s declared dependency names exactly, and that every package with a `lint` script now has a corresponding `eslint.config.js` importing the shared base (checked programmatically — see the `grep`/loop output in this session's tool transcript, all six packages confirmed present).
- **Fix #3 (Jest config):** confirmed the new `jest.config.js` matches the working pattern in `apps/backend/jest.config.js` (same base import, same `preset`/`testMatch` shape).
- **Fix #4 (dependency hoisting):** confirmed via a Python script that iterated every leaf `package.json` and verified none of the five hoisted dependency names remain — zero overlap found, output captured in this session's transcript.
- **Fix #5 (breaking-change script):** re-read the rewritten script's control flow line by line; confirmed it now exits non-zero on a missing baseline unless `--init` is passed, and exits non-zero if `--init` is passed while a baseline already exists (preventing a silent overwrite).
- **Fix #6/#7 (CI security):** confirmed via `yaml.safe_load` that the workflow file is still syntactically valid after editing, and manually confirmed the `permissions` block and the exact audit command text.
- **Fix #9 (CODEOWNERS):** manually reviewed against GitHub's documented CODEOWNERS syntax rules (a pattern line needs ≥1 owner; a comment-only file is valid).
- **Fix #10 (ErrorReporter narrowing) — this one has real, executed proof, not just inspection:**
  - **Compile-time rejection, executed:** a new file, `type-safety.test-d.ts`, calls `captureMessage`/`addSafeBreadcrumb` with plain strings under `@ts-expect-error`, and calls them with valid enum values with no such marker. Running `tsc --noEmit --strict` against `types.ts` + this file produced **zero errors** — meaning every `@ts-expect-error` line genuinely triggered a real type error (an unmatched `@ts-expect-error` is itself a compile error in TypeScript, so a clean run is only possible if the rejections are real).
  - **Proof the test would catch a regression, executed:** I then created an isolated copy of `types.ts` with the narrowing deliberately reverted (both methods back to plain `string`) and re-ran the exact same compile-time test file against it. Result: **3 errors, all `TS2578: Unused '@ts-expect-error' directive'`** — exactly the failure signature that proves the test is real and would block a future accidental regression, not just theoretically. The real, hardened `types.ts` on disk was never touched by this negative test (confirmed via `diff`).
  - **Full module re-verification:** after all interface changes, `types.ts` + `scrub.ts` + `console-reporter.ts` + `sentry-adapter.ts` + `index.ts` were re-compiled together with `tsc --noEmit --strict` — **zero errors.**

---

## 3. Runtime scrubbing tests — actually executed, not just read

This is the most important upgrade in this session: rather than only tracing `scrub()`'s logic by eye, I **compiled `scrub.ts` to plain JavaScript** using the TypeScript compiler already available in this environment, and **executed the compiled code directly with Node** against 45 real runtime assertions covering every category from your review (nested fields, case variation, phone/email name variants, nested coordinate-like objects, message-content alternative keys `body`/`content`/`msg`, signed-URL query parameters embedded in an otherwise-unlisted field name, an `Authorization:` value embedded in free text outside a `headers` object, arrays of objects, circular references, null/undefined, and — critically — **non-mutation of the input object**).

**Result: 45/45 real runtime assertions passed.**

**Regression-catching proof, also actually executed:** I created an isolated copy of `scrub.ts` with `'password'` deliberately removed from the denylist, compiled *that* broken copy, and ran it — the password leaked through unredacted (`{"password":"hunter2"}`), confirming that the real assertion (`expect(output.password).toBe('[REDACTED]')`) in `scrub.test.ts` would have failed and blocked CI on exactly this kind of regression. The real `scrub.ts` on disk was never touched by this negative test (confirmed via `diff` immediately after).

**What this does and doesn't prove:** this is genuine, executed proof that the `scrub()` function's logic is correct against 45 concrete cases, including the specific ones you asked me to add. It is **not** the same as running the actual `scrub.test.ts` file through the real `jest`/`ts-jest` toolchain declared in `package.json` — that still requires `pnpm install`, which this session cannot do. I'm being precise about this distinction rather than blurring it: the logic is proven correct; the exact declared test-runner pipeline (Jest matchers, `describe`/`it` reporting, CI integration) is not yet exercised.

---

## 4. Every file changed in this hardening pass

```
package.json                                        (hoisted devDependencies)
apps/admin/package.json                             (removed duplicated deps)
apps/backend/package.json                           (removed duplicated deps)
apps/mobile/package.json                             (removed duplicated deps)
packages/shared-config/package.json                  (fixed eslint dep names)
packages/shared-types/package.json                    (removed duplicated deps, added lint script, fixed test script)
packages/ui-admin/package.json                        (removed duplicated deps)
packages/ui-mobile/package.json                       (removed duplicated deps)
apps/backend/eslint.config.js                         (new)
apps/mobile/eslint.config.js                          (new)
apps/admin/eslint.config.js                           (new)
packages/ui-mobile/eslint.config.js                   (new)
packages/ui-admin/eslint.config.js                    (new)
packages/shared-types/eslint.config.js                (new)
packages/shared-types/jest.config.js                  (new)
packages/shared-types/src/error-reporting/types.ts    (narrowed interface)
packages/shared-types/src/error-reporting/console-reporter.ts   (matches narrowed interface)
packages/shared-types/src/error-reporting/sentry-adapter.ts     (matches narrowed interface)
packages/shared-types/src/error-reporting/scrub.ts    (added content/msg to denylist, signed-query-param pattern, Authorization: value pattern)
packages/shared-types/src/error-reporting/scrub.test.ts         (expanded to cover every requested category + non-mutation)
packages/shared-types/src/error-reporting/type-safety.test-d.ts (new -- compile-time rejection proof)
scripts/openapi/breaking-change-check.js              (no silent baseline creation; --init required; detects newly-required fields)
.github/workflows/ci.yml                              (permissions block; explicit audit severity; documented action-pinning gap; documented expected breaking-check failure)
CODEOWNERS                                            (fixed malformed wildcard rule)
docs/getting-started.md                               (per-OS instructions; honest mobile-setup framing; baseline-init step)
docs/openapi.md                                       (updated to describe hardened baseline behavior)
docs/error-reporting.md                               (updated to describe the narrowed interface)
README.md                                             (documented the dependency-hoisting rationale)
```

---

## 5. Original T1 acceptance criteria — updated PASS/FAIL

| Criterion | Result |
|---|---|
| A clean clone installs successfully | **FAIL / BLOCKED** — cannot be run without network access in this tool. Not marked "not verifiable" as a dismissal — it is verifiable, just not by me, here. See Section 6's runbook. |
| The monorepo builds successfully | **BLOCKED**, same reason. |
| Mobile/backend/admin scaffolds start or build | **BLOCKED** for a real start/build. Static correctness of backend's TypeScript logic re-confirmed this session. |
| Every shared package builds | **BLOCKED** for a real `tsc`-against-installed-deps build. `shared-types/src/error-reporting/*` specifically **PASSES** in isolation (proven twice this session, before and after the interface narrowing). |
| CI runs automatically on a PR | **BLOCKED** — no real GitHub repository exists yet for this scaffold. |
| All CI checks pass | **BLOCKED**, same reason — and, correctly, the breaking-change check is now *designed* to fail until the baseline-init step happens (see Section 6, step 1). |
| Turborepo caching functions | **BLOCKED**. |
| OpenAPI document lints successfully | **PASS (by simulation)** — `lint.js`'s exact logic re-run against the current (unchanged) spec: 16/16 operations valid. |
| Generated TypeScript types reproducible | **BLOCKED** — needs `openapi-typescript` installed. |
| CI detects stale generated types | **Logic reviewed, unexecuted** — script correctness confirmed by reading; not run against real generated output. |
| Breaking-change baseline exists | **Intentionally absent** — will correctly fail CI until a human runs `openapi:baseline:init` (this is now the *correct*, designed behavior, not a bug). |
| Contract-test harness runs | **BLOCKED** — needs Jest installed. |
| ErrorReporter scrubbing tests prove redaction | **PASS, executed** — 45/45 real runtime assertions against compiled JS, including a proven regression-catching check (Section 3). |
| No production Sentry delivery enabled | **PASS** — `SentryAdapter.deliveryEnabled` is structurally `false` whenever `environment === 'production'`; confirmed by reading the constructor logic (unchanged this session; no real SDK installed at all). |
| No secrets committed | **PASS** — re-scanned after every edit this session; clean. |
| No functional admin feature exists | **PASS** — unchanged, one placeholder route. |
| No OAuth button appears | **PASS** — unchanged, confirmed no OAuth UI component exists. |
| No later-phase product feature implemented | **PASS** — full file tree re-reviewed against the T1 scope list after this session's edits; nothing added exceeds T1 scope. |

---

## 6. The exact networked-machine runbook

A human (or a real CI runner) with network access should run these in order. Each step lists what to check off.

```sh
# 1. Environment
nvm install            # reads .nvmrc -- confirm it resolves to 20.16.0, not whatever is ambient
corepack enable
corepack prepare pnpm@9.9.0 --activate
node -v                # expect v20.16.0
pnpm -v                # expect 9.9.x

# 2. Clean install -- this is the FIRST real unknown. Expect to spend some
#    time here resolving any version-compatibility issue between the pinned
#    package versions (all were chosen for plausibility, not confirmed
#    against the live registry -- document any adjustment made).
rm -rf node_modules apps/*/node_modules packages/*/node_modules pnpm-lock.yaml
pnpm install
# ^ if this fails: fix the specific version conflict, do NOT loosen strict
#   mode or delete a check to make it pass. Commit the resulting
#   pnpm-lock.yaml -- a lockfile did not exist before this step.

# 3. OpenAPI baseline (one-time, deliberate, reviewed)
pnpm openapi:baseline:init
git diff packages/shared-types/openapi/openapi.baseline.yaml   # review it
git add packages/shared-types/openapi/openapi.baseline.yaml
git commit -m "Establish OpenAPI breaking-change baseline"

# 4. OpenAPI generation + staleness self-check
pnpm openapi:lint
pnpm openapi:generate
git status packages/shared-types/src/generated/api.ts   # should now exist
pnpm openapi:check-stale     # expect PASS immediately after generating
# Negative check: hand-edit generated/api.ts, re-run check-stale, expect FAIL,
# then regenerate and confirm it passes again -- this proves the check is real.

# 5. Format / lint / typecheck
pnpm format
pnpm lint          # expect this to actually run ESLint now (was broken before this session's fix)
pnpm typecheck      # this is the FIRST real cross-package typecheck against installed
                    # dependency types -- the isolated tsc checks in this report are not a substitute

# 6. Tests -- with a deliberate-failure proof, as you required
pnpm test
#   Negative check: temporarily break one assertion in scrub.test.ts (e.g.
#   flip an expected value), confirm `pnpm --filter @app/shared-types test`
#   fails, then revert and confirm it passes -- proves the suite isn't a
#   no-op. Record the exact test count Jest reports (expect 18 tests in
#   scrub.test.ts based on the current file, plus HealthController's 1 unit
#   test, plus the 1 e2e test, plus the 1 contract-harness placeholder).

# 7. Builds + Turborepo cache evidence
pnpm build
pnpm build              # run again immediately -- record which tasks show "cache hit" vs "cache miss"
touch packages/shared-types/src/index.ts && pnpm build   # confirm dependents rebuild, unrelated packages stay cached

# 8. Backend
pnpm --filter @app/backend start:dev &
curl -s http://localhost:3000/health/live   # expect {"status":"ok"}
kill %1

# 9. Admin
pnpm --filter @app/admin dev &   # visit http://localhost:3000, confirm the placeholder text renders
kill %1
pnpm --filter @app/admin build   # production build

# 10. Mobile -- generate native projects FIRST (see apps/mobile/*/README.md),
#     preserving this repo's existing App.tsx/index.js/package.json rather
#     than creating a second throwaway RN project and copying files over.
#     Then:
pnpm --filter @app/mobile android   # Linux/macOS/Windows with Android SDK
# iOS requires a macOS machine -- track this as its own explicit pending
# item if unavailable; do not claim the mobile scaffold fully verified
# without it, per your instruction.

# 11. Push to a real repository and open a test PR
git remote add origin <real-repo-url>
git push -u origin main
# open a PR; confirm the workflow triggers, every job runs, and -- per your
# requirement -- deliberately introduce one failure of each kind (a lint
# error, a type error, a failing test, a stale generated file, a breaking
# OpenAPI change, a scrubbing-test failure, a build failure), confirm CI
# fails on each, then revert and confirm CI passes.

# 12. Security follow-ups requiring network access
#   - Look up and pin actions/checkout, actions/setup-node, pnpm/action-setup,
#     and trufflesecurity/trufflehog to specific commit SHAs (documented as
#     a required TODO directly in ci.yml this session).
#   - Re-run `pnpm audit` and decide, with real data, whether the temporary
#     high-severity exception documented in ci.yml can be closed.
```

---

## 7. Remaining genuine blockers before T2 (unchanged in kind, narrower in scope than before this hardening pass)

1. **No network access in this tool** — the central blocker, unchanged. Everything in Section 6 depends on it.
2. **React Native native projects still don't exist** — unchanged; still needs the RN CLI with network access.
3. **Dependency version pins are unconfirmed against the live registry** — unchanged; the first `pnpm install` attempt should be treated as normal version-resolution hardening, not a sign the scaffold's design is wrong.
4. **Third-party GitHub Actions are not yet pinned to commit SHAs** — newly and explicitly documented in `ci.yml` itself as a required follow-up, narrower in scope now that it's the *only* unresolved CI-security item from your review (permissions and audit severity are now fixed).
5. **The OpenAPI breaking-change baseline does not exist yet, by design** — this is now correct, intentional, documented behavior (Section 6, step 3), not an oversight.

I have not marked any of these as resolved. T2 should remain blocked until a human or a real CI runner executes Section 6 and reports back actual pass/fail results.
