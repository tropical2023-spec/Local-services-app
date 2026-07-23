# Error reporting: the ErrorReporter abstraction

**Never import a vendor error-tracking SDK (e.g., `@sentry/*`) directly
anywhere in `apps/mobile`, `apps/backend`, or `apps/admin`.** Use the
`ErrorReporter` interface exported from `@app/shared-types`
(`packages/shared-types/src/error-reporting/`).

## Why

A raw SDK call has no structural guarantee that a private field --
message text, a coordinate, a token, a reporter's identity -- doesn't end
up in a payload sent to a third party. `ErrorReporter` only accepts a
fixed, allow-listed `SafeErrorContext` shape (see `types.ts`) and every
payload additionally passes through `scrub()` (`scrub.ts`), a
defense-in-depth second layer that redacts anything matching a denylisted
field name or a denylisted value pattern (bearer tokens, lat/lng pairs,
signed-URL query parameters) even if it somehow got attached by mistake.

**`captureMessage` and `addSafeBreadcrumb` do not accept free-form
strings.** An earlier draft of this interface did, and that was narrowed
after review specifically because a `message: string` parameter is exactly
the kind of escape hatch a future call site could misuse to pass user text,
an interpolated request body, or exception detail. Both now only accept a
value from a fixed enum (`SafeMessageCode` / `SafeBreadcrumbCode` in
`types.ts`) -- adding a new event requires deliberately extending that
enum in review, not just calling the function with a new string.
`type-safety.test-d.ts` is a compile-time test proving arbitrary strings
are rejected (verified in this session -- see the T1 verification report
for the exact command and output).

## What's disabled, and why

Per Phase 6 Final Addendum, Section 3, the following are explicitly
disabled for this build (see `REQUIRED_PRIVACY_CONTROLS` in
`sentry-adapter.ts`): Session Replay, screenshot/screen-recording capture,
network-body capture, text-input capture, and unrestricted console
breadcrumbs. Request/response bodies, auth headers, and cookies are never
sent at all.

## Rollout gate

Sentry is enabled in `development` and `staging` first. **Production event
delivery requires a separate, later review** confirming the scrubbing
tests pass and `REQUIRED_PRIVACY_CONTROLS` is actually asserted against the
real SDK's init configuration -- it is not turned on automatically just
because staging worked.

## Testing

`scrub.test.ts` submits representative sensitive payloads (passwords,
tokens, phone/email, coordinates, message text, search queries, signed
URLs, reporter identity, moderation evidence) and asserts every one is
redacted before anything would be transmitted. This suite is a hard CI
requirement, not an optional check.
