import { toUserSafeError, type ErrorTaxonomyCode, type UserSafeError } from '@openwebclient/data-types/error';
import type { ServerProbeErrorCode } from './types.ts';

/** Mapped `ERR-*` taxonomy payload with optional LAN Bridge recovery hint. */
export interface MappedServerError {
  readonly code: ErrorTaxonomyCode;
  readonly userSafeError: UserSafeError;
  readonly showLanBridgeHint: boolean;
  readonly recoveryHint?: string;
}

const LAN_BRIDGE_HINT =
  'On HTTPS pages or strict LANs, run the OpenClient LAN Bridge or configure an HTTPS Gateway URL.';

const AUTH_CREDENTIAL_ERROR_RE = /401|unauthorized|invalid.*(password|credential|user)|expired|token/;
const AUTH_EXPIRED_TOKEN_RE = /expired|token/;
const AUTH_FORBIDDEN_ERROR_RE = /403|forbidden|access denied|disabled/;
const NETWORK_FETCH_ERROR_RE = /failed to fetch|network|cors|mixed|timeout|abort|econnrefused/;
const CORS_OR_MIXED_ERROR_RE = /cors|mixed/;

/** Descriptor metadata coupled to each `ServerProbeErrorCode`. */
export interface ServerProbeErrorDescriptor {
  readonly code: ServerProbeErrorCode;
  readonly taxonomyCode: ErrorTaxonomyCode;
  readonly showLanBridgeHint: boolean;
  readonly defaultMessage: string;
}

const probeDescriptor = (
  code: ServerProbeErrorCode,
  taxonomyCode: ErrorTaxonomyCode,
  showLanBridgeHint: boolean,
  defaultMessage: string,
): ServerProbeErrorDescriptor =>
  Object.freeze({ code, taxonomyCode, showLanBridgeHint, defaultMessage });

/** Exhaustive compile-time registry coupling every `ServerProbeErrorCode` to its taxonomy and hint policy. */
export const SERVER_PROBE_ERROR_REGISTRY: Readonly<
  Record<ServerProbeErrorCode, ServerProbeErrorDescriptor>
> = Object.freeze({
  INVALID_URL: probeDescriptor('INVALID_URL', 'ERR-NET-001', false, 'Server URL is invalid or malformed.'),
  MIXED_CONTENT: probeDescriptor('MIXED_CONTENT', 'ERR-NET-003', true, 'HTTP server blocked from HTTPS origin.'),
  CORS_OR_PNA_BLOCKED: probeDescriptor('CORS_OR_PNA_BLOCKED', 'ERR-NET-003', true, 'Blocked by CORS or Private Network Access policy.'),
  TIMEOUT: probeDescriptor('TIMEOUT', 'ERR-NET-001', true, 'Server health probe timed out.'),
  HTTP_ERROR: probeDescriptor('HTTP_ERROR', 'ERR-NET-001', true, 'Server returned an HTTP error during health probe.'),
});

/** Maps a `ServerProbeErrorCode` or HTTP status to an `ERR-NET-*` `UserSafeError`. */
export const mapProbeErrorToUserSafe = (
  errorCode: ServerProbeErrorCode | undefined,
  message: string,
): MappedServerError => {
  const registered = errorCode ? SERVER_PROBE_ERROR_REGISTRY[errorCode] : undefined;
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  const code: ErrorTaxonomyCode = registered
    ? registered.taxonomyCode
    : isOffline
      ? 'ERR-NET-002'
      : 'ERR-NET-001';
  const showLanBridgeHint = registered?.showLanBridgeHint ?? false;

  return {
    code,
    userSafeError: toUserSafeError({ code, message: message || registered?.defaultMessage || '' }),
    showLanBridgeHint,
    ...(showLanBridgeHint ? { recoveryHint: LAN_BRIDGE_HINT } : {}),
  };
};

/** Classifies an authentication failure into `ERR-AUTH-*` or `ERR-NET-*` `UserSafeError`. */
export const mapAuthErrorToUserSafe = (err: unknown, fallbackMessage: string): MappedServerError => {
  const message = err instanceof Error && err.message ? err.message : fallbackMessage;
  const lower = message.toLowerCase();

  if (AUTH_CREDENTIAL_ERROR_RE.test(lower)) {
    const code: ErrorTaxonomyCode = AUTH_EXPIRED_TOKEN_RE.test(lower) ? 'ERR-AUTH-001' : 'ERR-AUTH-003';
    return {
      code,
      userSafeError: toUserSafeError({ code, message }),
      showLanBridgeHint: false,
      recoveryHint: 'Verify your username and password, or use QuickConnect.',
    };
  }

  if (AUTH_FORBIDDEN_ERROR_RE.test(lower)) {
    const code: ErrorTaxonomyCode = 'ERR-AUTH-002';
    return {
      code,
      userSafeError: toUserSafeError({ code, message }),
      showLanBridgeHint: false,
      recoveryHint: 'Ask your Jellyfin server administrator to grant access.',
    };
  }

  if (NETWORK_FETCH_ERROR_RE.test(lower)) {
    const code: ErrorTaxonomyCode = CORS_OR_MIXED_ERROR_RE.test(lower) ? 'ERR-NET-003' : 'ERR-NET-001';
    return {
      code,
      userSafeError: toUserSafeError({ code, message }),
      showLanBridgeHint: true,
      recoveryHint: LAN_BRIDGE_HINT,
    };
  }

  const code: ErrorTaxonomyCode = 'ERR-AUTH-003';
  return {
    code,
    userSafeError: toUserSafeError({ code, message }),
    showLanBridgeHint: false,
    recoveryHint: 'Verify your credentials and server connection, then retry.',
  };
};
