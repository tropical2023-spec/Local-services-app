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
 * Development-only ErrorReporter implementation. Writes scrubbed output to
 * the console rather than any external vendor -- useful before Sentry is
 * wired in, and as a safe default for local/CI test runs so nothing ever
 * reaches a real vendor from an automated test.
 */
export class ConsoleErrorReporter implements ErrorReporter {
  private context: Partial<SafeErrorContext> = {};

  captureException(error: unknown, context?: SafeErrorContext): void {
    // Only String(error) is captured (typically "Error: <message>") --
    // .stack is deliberately never read here, so this can never leak stack
    // frames that might contain interpolated request data.
    // eslint-disable-next-line no-console
    console.error(
      '[ErrorReporter:exception]',
      scrub({ error: String(error), context: { ...this.context, ...context } }),
    );
  }

  captureMessage(code: SafeMessageCode, params?: SafeMessageParams, context?: SafeErrorContext): void {
    // eslint-disable-next-line no-console
    console.warn(
      '[ErrorReporter:message]',
      scrub({ code, params, context: { ...this.context, ...context } }),
    );
  }

  setSafeContext<K extends keyof SafeErrorContext>(key: K, value: SafeErrorContext[K]): void {
    this.context[key] = value;
  }

  clearIdentity(): void {
    delete this.context.pseudonymousUserId;
  }

  addSafeBreadcrumb(category: SafeBreadcrumbCategory, code: SafeBreadcrumbCode): void {
    // eslint-disable-next-line no-console
    console.debug('[ErrorReporter:breadcrumb]', category, code);
  }
}
