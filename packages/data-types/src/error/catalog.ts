import type {
  ErrorRecoveryAction,
  ErrorRegistryEntry,
  ErrorSeverity,
  ErrorTaxonomyCode,
  UserSafeError,
} from './types.ts';

const entry = (
  code: ErrorTaxonomyCode,
  domain: ErrorRegistryEntry['domain'],
  category: string,
  severity: ErrorSeverity,
  title: string,
  userMessage: string,
  retryable: boolean,
  defaultActions: ReadonlyArray<ErrorRecoveryAction>,
  isBusinessRestriction = false,
): ErrorRegistryEntry => Object.freeze({
  code,
  domain,
  category,
  severity,
  title,
  userMessage,
  retryable,
  isBusinessRestriction,
  alertOps: !isBusinessRestriction,
  defaultActions: Object.freeze([...defaultActions]),
});

/** Exhaustive Layer 0 error taxonomy registry (`ERR-*` operational faults and `BEX-*` policy gates). */
export const ERROR_REGISTRY: Readonly<Record<ErrorTaxonomyCode, ErrorRegistryEntry>> = Object.freeze({
  'ERR-NET-001': entry('ERR-NET-001', 'NET', 'network', 'error', 'Server Unreachable', 'Unable to reach media server.', true, ['reconnect', 'retry', 'home', 'copy-code']),
  'ERR-NET-002': entry('ERR-NET-002', 'NET', 'network', 'warn', 'Offline', 'Network connection offline.', true, ['retry', 'home']),
  'ERR-NET-003': entry('ERR-NET-003', 'NET', 'network', 'error', 'Secure Connection Failed', 'Secure connection failed.', true, ['reconnect', 'home', 'copy-code']),
  'ERR-AUTH-001': entry('ERR-AUTH-001', 'AUTH', 'auth', 'warn', 'Session Expired', 'Session expired. Sign in again.', false, ['reauth', 'home', 'copy-code']),
  'ERR-AUTH-002': entry('ERR-AUTH-002', 'AUTH', 'auth', 'warn', 'Access Denied', 'Access denied for this resource.', false, ['reauth', 'home', 'copy-code']),
  'ERR-AUTH-003': entry('ERR-AUTH-003', 'AUTH', 'auth', 'error', 'Authentication Failed', 'Authentication failed. Sign in again.', false, ['reauth', 'home', 'copy-code']),
  'ERR-DRM-001': entry('ERR-DRM-001', 'DRM', 'drm', 'error', 'License Request Failed', 'License request failed.', true, ['retry', 'home', 'copy-code']),
  'ERR-DRM-002': entry('ERR-DRM-002', 'DRM', 'drm', 'error', 'Unsupported Protection', 'Content protection unsupported on this device.', false, ['home', 'copy-code']),
  'ERR-DRM-003': entry('ERR-DRM-003', 'DRM', 'drm', 'warn', 'Output Protection Required', 'HDCP display output required.', false, ['home', 'copy-code']),
  'ERR-PLAY-001': entry('ERR-PLAY-001', 'PLAY', 'playback', 'error', 'Playback Error', 'Media playback error.', true, ['retry', 'home', 'copy-code']),
  'ERR-PLAY-002': entry('ERR-PLAY-002', 'PLAY', 'playback', 'error', 'Stream Unavailable', 'Media stream segments unavailable.', true, ['retry', 'reconnect', 'home', 'copy-code']),
  'ERR-PLAY-003': entry('ERR-PLAY-003', 'PLAY', 'playback', 'warn', 'No Playable Source', 'No compatible playback source.', false, ['home', 'copy-code']),
  'ERR-SUB-001': entry('ERR-SUB-001', 'SUB', 'playback', 'warn', 'Subtitles Unavailable', 'Subtitle track failed to load.', true, ['retry', 'dismiss']),
  'ERR-SUB-002': entry('ERR-SUB-002', 'SUB', 'playback', 'warn', 'Subtitle Format Error', 'Subtitle track could not be parsed.', false, ['dismiss']),
  'ERR-ROUTE-404': entry('ERR-ROUTE-404', 'ROUTE', 'deeplink', 'warn', 'Not Found', 'Requested item not found.', false, ['home', 'copy-code']),
  'ERR-ROUTE-400': entry('ERR-ROUTE-400', 'ROUTE', 'deeplink', 'warn', 'Invalid Link', 'Invalid link or parameters.', false, ['home', 'copy-code']),
  'ERR-SRV-500': entry('ERR-SRV-500', 'SRV', 'api', 'error', 'Server Error', 'Unexpected server error.', true, ['retry', 'home', 'copy-code']),
  'ERR-SRV-503': entry('ERR-SRV-503', 'SRV', 'api', 'error', 'Service Unavailable', 'Server temporarily unavailable.', true, ['retry', 'reconnect', 'home', 'copy-code']),
  'BEX-MATURED-CONTENT': entry('BEX-MATURED-CONTENT', 'BEX', 'maturity', 'info', 'Maturity Restriction', 'Restricted by profile maturity settings.', false, ['home'], true),
  'BEX-PREMIUM-REQUIRED': entry('BEX-PREMIUM-REQUIRED', 'BEX', 'auth', 'info', 'Plan Upgrade Required', 'Active premium plan required.', false, ['home'], true),
  'BEX-PREMIUM-DUB-REQUIRED': entry('BEX-PREMIUM-DUB-REQUIRED', 'BEX', 'auth', 'info', 'Premium Audio Track', 'Audio track requires a premium plan.', false, ['dismiss', 'home'], true),
  'BEX-GEO-LOCATION': entry('BEX-GEO-LOCATION', 'BEX', 'auth', 'info', 'Region Unavailable', 'Unavailable in your region.', false, ['home'], true),
  'BEX-COMING-SOON-CONTENT': entry('BEX-COMING-SOON-CONTENT', 'BEX', 'api', 'info', 'Coming Soon', 'Not yet available for playback.', false, ['home'], true),
  'BEX-UNAVAILABLE-CONTENT': entry('BEX-UNAVAILABLE-CONTENT', 'BEX', 'api', 'info', 'Unavailable', 'Currently unavailable in catalog.', false, ['home'], true),
  'BEX-STREAM-LIMIT-REACHED': entry('BEX-STREAM-LIMIT-REACHED', 'BEX', 'concurrency', 'warn', 'Stream Limit Reached', 'Maximum concurrent streams reached.', true, ['retry', 'home'], true),
  'BEX-OFFLINE-UNAVAILABLE': entry('BEX-OFFLINE-UNAVAILABLE', 'BEX', 'network', 'info', 'Offline Unavailable', 'Unavailable for offline playback.', false, ['home'], true),
});

const REGISTRY_ENTRIES = Object.values(ERROR_REGISTRY);
const REGISTRY_BY_CODE = new Map<string, ErrorRegistryEntry>(REGISTRY_ENTRIES.map((item) => [item.code, item]));

/** Looks up a canonical `ERROR_REGISTRY` entry by taxonomy code, returning `null` if unknown. */
export const lookupErrorRegistryEntry = (code: unknown): ErrorRegistryEntry | null =>
  typeof code === 'string' ? (REGISTRY_BY_CODE.get(code) ?? null) : null;

const scrubUnsafeText = (raw: string): string =>
  raw
    .replace(/https?:\/\/[^\s)]+/gi, '[redacted-url]')
    .replace(/\b(bearer|token|apikey|api_key|password|secret)\s*[:=]\s*\S+/gi, '$1=[redacted]')
    .replace(/\s+at\s+\S+\s*\([^)]+\)/g, '')
    .trim();

/** Input options for constructing a PII-scrubbed `UserSafeError`. */
export interface ToUserSafeErrorInput {
  readonly code?: string;
  readonly category?: string;
  readonly severity?: ErrorSeverity;
  readonly title?: string;
  readonly message?: string;
  readonly correlationId?: string;
  readonly retryable?: boolean;
  readonly actions?: ReadonlyArray<ErrorRecoveryAction>;
  readonly timestamp?: number;
}

/** Converts an internal or taxonomy code into a scrubbed, user-safe `UserSafeError`. */
export const toUserSafeError = (input: ToUserSafeErrorInput = {}): UserSafeError => {
  const matched = lookupErrorRegistryEntry(input.code);
  const scrubbedMessage = typeof input.message === 'string' ? scrubUnsafeText(input.message) : '';
  const actions = input.actions?.length
    ? Object.freeze([...input.actions])
    : matched?.defaultActions ?? Object.freeze(['retry', 'home'] as const);

  return Object.freeze({
    code: matched?.code ?? (input.code || 'ERR-SRV-500'),
    category: matched?.category ?? (input.category || 'unknown'),
    severity: matched?.severity ?? (input.severity || 'error'),
    title: matched?.title ?? (input.title || 'Something Went Wrong'),
    message: scrubbedMessage || matched?.userMessage || 'An unexpected error occurred.',
    correlationId: input.correlationId || `err-${Date.now().toString(36)}`,
    retryable: input.retryable ?? matched?.retryable ?? true,
    isBusinessRestriction: matched?.isBusinessRestriction ?? false,
    actions,
    timestamp: input.timestamp ?? Date.now(),
  });
};
