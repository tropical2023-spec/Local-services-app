/**
 * ErrorReporter -- the ONLY sanctioned way for any app in this monorepo to
 * report an exception/message/breadcrumb to an external error-tracking
 * vendor.
 *
 * Why this exists (Phase 6 Final Addendum, Section 3): a raw vendor SDK
 * call has no structural guarantee that private fields (message content,
 * tokens, coordinates, reporter identity, free-form user text, etc.) won't
 * end up in the payload. This interface is deliberately narrow: every
 * parameter shape here is either a fixed enum/union or a value drawn from
 * an allow-listed type -- there is no parameter anywhere that accepts an
 * arbitrary, developer-supplied string.
 *
 * This is a genuine hardening over an earlier draft of this interface,
 * which originally accepted `message: string` on captureMessage() and
 * `safeMessage: string` on addSafeBreadcrumb(). Both were narrowed after
 * review because a free-form string parameter is exactly the kind of
 * escape hatch a future call site could misuse to pass user-provided text,
 * an interpolated request body, or exception detail -- regardless of how
 * the parameter is named or commented. See scrub.test.ts and
 * type-safety.test-d.ts for the tests proving this narrowing actually
 * rejects arbitrary strings, both at compile time and at runtime.
 */

/**
 * The fixed, allow-listed set of context keys any app may attach to an
 * error report. Adding a new key requires deliberately extending this type
 * (and, in review, asking "is this safe to send to a third party?") --
 * it is not something a call site can expand ad hoc.
 */
export interface SafeErrorContext {
  screenName?: string;
  routeName?: string;
  httpStatus?: number;
  httpMethod?: string;
  /** A stable operation identifier, e.g. "send_message" -- never a raw endpoint path with IDs interpolated. */
  operation?: string;
  /** Pseudonymous analytics/error-tracking ID -- never email, phone, username, or the raw account UUID. */
  pseudonymousUserId?: string;
  environment?: 'development' | 'staging' | 'production';
  releaseVersion?: string;
  errorCode?: string;
}

/**
 * The fixed set of non-exception "something worth knowing about happened"
 * events a caller may report. This is intentionally an enum, not a free
 * string -- adding a new event requires adding it here, in review, rather
 * than any call site being able to invent new message text (which could
 * otherwise become a place to smuggle through user-provided content).
 */
export const SAFE_MESSAGE_CODE = [
  'session_restore_failed',
  'refresh_token_reuse_detected',
  'account_state_resolution_slow',
  'websocket_reconnect_exhausted',
  'offline_queue_flush_failed',
  'draft_conflict_detected',
  'unexpected_empty_response',
] as const;
export type SafeMessageCode = (typeof SAFE_MESSAGE_CODE)[number];

/**
 * Optional structured parameters for a SafeMessageCode. Every value here
 * must itself be one of these primitive, non-content types -- there is no
 * `details: string` catch-all, specifically so a caller cannot pass
 * request/response data or user text "just this once."
 */
export interface SafeMessageParams {
  attemptCount?: number;
  durationMs?: number;
  httpStatus?: number;
  queueLength?: number;
}

export type SafeBreadcrumbCategory =
  | 'navigation'
  | 'auth'
  | 'network'
  | 'websocket'
  | 'user_action';

/**
 * The fixed set of breadcrumb events. Like SafeMessageCode, this is an
 * enum specifically so a breadcrumb can never carry free-form text --
 * "the user tapped something" is representable; "what the user typed" is
 * not, by construction.
 */
export const SAFE_BREADCRUMB_CODE = [
  'screen_viewed',
  'button_tapped',
  'form_submitted',
  'api_call_started',
  'api_call_succeeded',
  'api_call_failed',
  'websocket_connected',
  'websocket_disconnected',
  'session_refreshed',
  'logged_out',
] as const;
export type SafeBreadcrumbCode = (typeof SAFE_BREADCRUMB_CODE)[number];

export interface ErrorReporter {
  captureException(error: unknown, context?: SafeErrorContext): void;
  /**
   * Deliberately NOT `captureMessage(message: string, ...)`. A `code` from
   * the fixed SafeMessageCode union, plus optional structured, non-content
   * params -- never a caller-supplied sentence.
   */
  captureMessage(code: SafeMessageCode, params?: SafeMessageParams, context?: SafeErrorContext): void;
  setSafeContext<K extends keyof SafeErrorContext>(key: K, value: SafeErrorContext[K]): void;
  /** Called on logout / account switch so no identity carries over between sessions. */
  clearIdentity(): void;
  /**
   * Deliberately NOT `addSafeBreadcrumb(category, safeMessage: string)`.
   * A `code` from the fixed SafeBreadcrumbCode union -- never free text.
   */
  addSafeBreadcrumb(category: SafeBreadcrumbCategory, code: SafeBreadcrumbCode): void;
}
