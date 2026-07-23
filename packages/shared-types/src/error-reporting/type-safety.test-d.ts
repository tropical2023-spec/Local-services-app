/**
 * Compile-time proof that arbitrary strings are REJECTED by
 * captureMessage/addSafeBreadcrumb, and that only SafeMessageCode /
 * SafeBreadcrumbCode values are accepted.
 *
 * This file is intentionally never executed by Jest (it contains code
 * that must fail to compile) -- it is a standalone `tsc --noEmit` target,
 * exercised the same way scrub.ts's other files were verified in this
 * session (see the T1 hardening report for the exact command). Each
 * `@ts-expect-error` directive PASSES only when the following line
 * actually produces a type error; if the narrowing in types.ts were ever
 * accidentally loosened back to `string`, these lines would themselves
 * start failing to compile (a `@ts-expect-error` with no actual error is
 * a compile error), which is what makes this a real, enforced test rather
 * than a comment.
 */
import type { ErrorReporter } from './types';

declare const reporter: ErrorReporter;

// --- Arbitrary strings must be REJECTED ---

// @ts-expect-error -- captureMessage must not accept an arbitrary string
reporter.captureMessage('the user typed: hello there');

// @ts-expect-error -- addSafeBreadcrumb must not accept an arbitrary string
reporter.addSafeBreadcrumb('user_action', 'user searched for mobile car detailing near 47.97,-122.20');

// @ts-expect-error -- captureMessage must not accept a template-interpolated string either
reporter.captureMessage(`session failed for user ${'some-id'}`);

// --- Only the approved enum values must be ACCEPTED (no error expected below) ---

reporter.captureMessage('refresh_token_reuse_detected');
reporter.captureMessage('offline_queue_flush_failed', { queueLength: 3, attemptCount: 2 });
reporter.addSafeBreadcrumb('websocket', 'websocket_disconnected');
reporter.addSafeBreadcrumb('navigation', 'screen_viewed');

// --- SafeMessageParams must not accept a free-form string field either ---

// @ts-expect-error -- params has no "details"/"message" free-text field
reporter.captureMessage('offline_queue_flush_failed', { details: 'anything at all' });
