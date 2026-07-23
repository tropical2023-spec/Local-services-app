/**
 * scrub() is the structured `beforeSend`-equivalent scrubbing function
 * required by Phase 6 Final Addendum, Section 3. It is deliberately a pure
 * function (input object in, cleaned object out) so it can be unit-tested
 * against representative sensitive payloads without needing the real
 * Sentry SDK installed -- see scrub.test.ts.
 *
 * This does NOT replace the allow-listed SafeErrorContext type in types.ts;
 * it is a defense-in-depth second layer that also scrubs whatever the
 * vendor SDK itself gathers automatically (e.g., a raw exception's own
 * `message`/`stack`, which could theoretically contain interpolated
 * sensitive values if a call site made a mistake upstream).
 */

const FIELD_NAME_DENYLIST = [
  'password',
  'password_hash',
  'passwordHash',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'cookie',
  'secret',
  'otp',
  'code',
  'phone',
  'email',
  'lat',
  'lng',
  'latitude',
  'longitude',
  'coordinate',
  'textBody',
  'text_body',
  'messageText',
  'content',
  'msg',
  'searchQuery',
  'query',
  'reporterId',
  'reporter_id',
  'evidence',
  'moderationReason',
  'moderation_reason',
  'signedUrl',
  'signed_url',
];

const VALUE_PATTERN_DENYLIST: RegExp[] = [
  // Bearer tokens / JWTs, and a raw "Authorization: <value>" fragment
  // even when it isn't wrapped in an object under a "headers" key.
  /Bearer\s+[A-Za-z0-9\-_.]+/gi,
  /Authorization:\s*[^\s,;]+/gi,
  // Simple lat,lng pair pattern
  /-?\d{1,3}\.\d{3,},\s*-?\d{1,3}\.\d{3,}/g,
  // Generic signed-URL-style query parameters embedded in any string
  // value, regardless of whether the containing field name itself is
  // denylisted (e.g., a "mediaUrl" field carrying a "?token=" parameter).
  /([?&](?:sig|signature|token|expires|auth)=)[^&\s]+/gi,
];

const REDACTED = '[REDACTED]';

function isDenylistedKey(key: string): boolean {
  const normalized = key.toLowerCase();
  return FIELD_NAME_DENYLIST.some((denied) => normalized.includes(denied.toLowerCase()));
}

function scrubString(value: string): string {
  let result = value;
  for (const pattern of VALUE_PATTERN_DENYLIST) {
    result = result.replace(pattern, REDACTED);
  }
  return result;
}

/**
 * Removes headers/cookies/request-response bodies wholesale (Phase 6:
 * "request and response bodies excluded", "authorization headers and
 * cookies removed") rather than trying to selectively scrub inside them --
 * a request/response body is exactly the kind of unstructured object most
 * likely to carry something private, so it is dropped entirely rather than
 * field-scrubbed.
 */
const WHOLESALE_DROP_KEYS = [
  'headers',
  'cookies',
  'request',
  'response',
  'requestBody',
  'responseBody',
  'body',
];

export function scrub<T>(input: T): T {
  return scrubValue(input, new WeakSet()) as T;
}

function scrubValue(value: unknown, seen: WeakSet<object>): unknown {
  if (value === null || value === undefined) return value;

  if (typeof value === 'string') {
    return scrubString(value);
  }

  if (typeof value !== 'object') {
    return value;
  }

  if (seen.has(value as object)) {
    return REDACTED;
  }
  seen.add(value as object);

  if (Array.isArray(value)) {
    return value.map((item) => scrubValue(item, seen));
  }

  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (WHOLESALE_DROP_KEYS.includes(key)) {
      result[key] = REDACTED;
      continue;
    }
    if (isDenylistedKey(key)) {
      result[key] = REDACTED;
      continue;
    }
    result[key] = scrubValue(val, seen);
  }
  return result;
}
