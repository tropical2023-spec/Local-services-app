/**
 * Hand-maintained shared enums/constants that aren't naturally expressed
 * as OpenAPI schema types (e.g., values used identically across apps but
 * not part of any single request/response body).
 */
export const ACCOUNT_STATUS = ['active', 'restricted', 'suspended', 'banned', 'deleted'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUS)[number];

export const TOKEN_SCOPE = ['full', 'restricted_appeal', 'banned_appeal'] as const;
export type TokenScope = (typeof TOKEN_SCOPE)[number];

export const MESSAGE_REQUEST_STATUS_EXTERNAL = ['none', 'pending', 'accepted', 'inactive'] as const;
export type MessageRequestStatusExternal = (typeof MESSAGE_REQUEST_STATUS_EXTERNAL)[number];
