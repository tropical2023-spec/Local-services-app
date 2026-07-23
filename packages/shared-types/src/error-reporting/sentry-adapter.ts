import type {
  ErrorReporter,
  SafeErrorContext,
  SafeBreadcrumbCategory,
  SafeBreadcrumbCode,
  SafeMessageCode,
  SafeMessageParams,
} from './types';
import { scrub } from './scrub';

/**
 * Structural adapter for Sentry (Phase 6 Final Addendum, Section 3).
 *
 * INTENTIONALLY NOT WIRED TO THE REAL SENTRY SDK YET in T1: per the T1
 * dependency constraints, the full future architecture is not installed
 * prematurely, and per the approved rollout gate, production event
 * delivery must not be enabled until the scrubbing tests + a dedicated
 * review have passed. This class defines the exact shape the real adapter
 * will have, with every required privacy control listed explicitly (as
 * either a real applied setting or a documented TODO tied to the SDK's
 * actual init call, added in the slice that turns Sentry on for real).
 *
 * Do not import `@sentry/*` anywhere else in the codebase -- this file is
 * the only place that boundary should ever be crossed, once the real SDK
 * is added.
 */
export interface SentryAdapterConfig {
  dsn: string | null; // null = delivery disabled (development default)
  environment: 'development' | 'staging' | 'production';
  releaseVersion: string;
}

/**
 * The fixed set of privacy controls that MUST be applied before this
 * adapter is considered safe to enable in any environment. Encoded here as
 * data (not just a comment) so a future init step can assert every one of
 * these is actually set, rather than trusting a person to remember.
 */
export const REQUIRED_PRIVACY_CONTROLS = {
  sendDefaultPii: false,
  requestBodies: 'none',
  responseBodies: 'none',
  removeAuthorizationHeaders: true,
  removeCookies: true,
  sessionReplayEnabled: false,
  screenshotCaptureEnabled: false,
  screenRecordingEnabled: false,
  networkBodyCaptureEnabled: false,
  textInputCaptureEnabled: false,
  consoleBreadcrumbsUnrestricted: false,
} as const;

export class SentryAdapter implements ErrorReporter {
  private context: Partial<SafeErrorContext> = {};
  private readonly deliveryEnabled: boolean;

  constructor(private readonly config: SentryAdapterConfig) {
    // Delivery is only ever enabled when a dsn is supplied AND the
    // environment is not production (production enablement is a separate,
    // later gate per the Final Addendum -- not flipped automatically here).
    this.deliveryEnabled = Boolean(config.dsn) && config.environment !== 'production';
  }

  captureException(error: unknown, context?: SafeErrorContext): void {
    const payload = this.buildPayload({ error: String(error) }, context);
    this.send(payload);
  }

  captureMessage(code: SafeMessageCode, params?: SafeMessageParams, context?: SafeErrorContext): void {
    const payload = this.buildPayload({ code, params }, context);
    this.send(payload);
  }

  setSafeContext<K extends keyof SafeErrorContext>(key: K, value: SafeErrorContext[K]): void {
    this.context[key] = value;
  }

  clearIdentity(): void {
    delete this.context.pseudonymousUserId;
  }

  addSafeBreadcrumb(_category: SafeBreadcrumbCategory, _code: SafeBreadcrumbCode): void {
    // TODO(sentry-integration-slice): forward to Sentry.addBreadcrumb once
    // the real SDK is wired in, passing only { category, code } -- never
    // arbitrary data. _category/_code are intentionally unused here until
    // that slice; kept as parameters now so the interface is stable.
  }

  private buildPayload(base: Record<string, unknown>, context?: SafeErrorContext) {
    return scrub({ ...base, context: { ...this.context, ...context, environment: this.config.environment } });
  }

  private send(_payload: unknown): void {
    if (!this.deliveryEnabled) return;
    // TODO(sentry-integration-slice): call the real Sentry SDK's capture
    // method with `_payload` here, only once REQUIRED_PRIVACY_CONTROLS has
    // been asserted against the SDK's actual init configuration in an
    // automated startup check.
  }
}
