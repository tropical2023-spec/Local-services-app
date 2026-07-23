# Getting started (new developer)

## Common steps (all platforms)

```sh
git clone <repo-url>
cd <repo>
corepack enable
corepack prepare pnpm@9.9.0 --activate
pnpm install
pnpm build
pnpm lint
pnpm typecheck
pnpm test
```

**One-time OpenAPI baseline step (required before `openapi:breaking-check` will pass in CI):**

```sh
pnpm openapi:baseline:init   # creates packages/shared-types/openapi/openapi.baseline.yaml
git add packages/shared-types/openapi/openapi.baseline.yaml
git commit -m "Establish OpenAPI breaking-change baseline"
```

This is deliberately a separate, manual, reviewed step -- see `docs/openapi.md`
for why the script refuses to create this file silently during an ordinary
CI run.

## Node/pnpm version management by OS

**macOS / Linux:** use `nvm` (`nvm install` reads `.nvmrc` automatically).

**Windows:** `nvm` (the Unix tool) does not work natively. Use either:
- [`nvm-windows`](https://github.com/coreybutler/nvm-windows) (`nvm install 20.16.0 && nvm use 20.16.0`), or
- WSL2 with a Linux distribution, using the macOS/Linux instructions above (recommended, since React Native's Android tooling and most of the JS ecosystem assume a POSIX shell).

## Running an app

```sh
pnpm --filter @app/backend start:dev   # http://localhost:3000/health/live
pnpm --filter @app/admin dev           # Next.js dev server
```

## Mobile -- platform-specific prerequisites

**This is NOT a one-command setup** -- React Native's native toolchains have
real prerequisites beyond `pnpm install`, and (per `apps/mobile/ios/README.md`
and `apps/mobile/android/README.md`) the native `ios/`/`android/` projects
must be generated before either of the commands below will do anything.

### Android (works on macOS, Linux, or Windows)
1. Install Android Studio, or at minimum the Android SDK command-line tools + platform-tools.
2. Set `ANDROID_HOME` (or `ANDROID_SDK_ROOT`) and add `platform-tools`/`emulator` to `PATH`.
3. Once `apps/mobile/android/` contains a real Gradle project (see that folder's README): `pnpm --filter @app/mobile android`.

### iOS (macOS only -- there is no supported way to build/run an iOS app on Linux or Windows)
1. Install Xcode (from the Mac App Store) and Xcode Command Line Tools.
2. Install CocoaPods (`sudo gem install cocoapods` or via Homebrew).
3. Once `apps/mobile/ios/` contains a real Xcode project: `cd apps/mobile/ios && pod install`, then `pnpm --filter @app/mobile ios`.

If your primary development machine is Windows or Linux, iOS builds/testing
require either a separate macOS machine, a macOS CI runner, or a cloud Mac
service -- there is no local workaround, and this document will not pretend
otherwise.

## Verifying the scaffold does what this README claims

See `docs/t1-verification-report-v2.md` for the exact, itemized record of
what has actually been executed and verified (vs. what still requires a
real networked developer machine or CI runner) as of the current state of
this repository.
