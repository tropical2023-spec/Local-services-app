/**
 * SafeLogger -- the only sanctioned logging entrypoint in the backend
 * (Phase 6 base document, Section 8: "a single 'safe logger' wrapper is
 * the only sanctioned logging entrypoint... so message content, tokens,
 * raw coordinates ... can't be accidentally logged by a new code path").
 *
 * T1 provides the structure and the scrubbing dependency; it is wired
 * into NestJS's logging system (replacing the default Logger app-wide)
 * once real business logic exists to log in T4+.
 */
import { scrub } from '@app/shared-types';

export class SafeLogger {
  log(message: string, meta?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.log(message, meta ? scrub(meta) : undefined);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.warn(message, meta ? scrub(meta) : undefined);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.error(message, meta ? scrub(meta) : undefined);
  }
}
