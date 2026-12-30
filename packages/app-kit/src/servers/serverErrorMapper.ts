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

/** Maps a `ServerProbeErrorCode` or HTTP status to an `ERR-NET-*` `UserSafeError`. */
export const mapProbeErrorToUserSafe = (
  errorCode: ServerProbeErrorCode | undefined,
  message: string,
): MappedServerError => {
  if (errorCode === 'MIXED_CONTENT' || errorCode === 'CORS_OR_PNA_BLOCKED') {
    const code: ErrorTaxonomyCode = 'ERR-NET-003';
    return {
      code,
      userSafeError: toUserSafeError({ code, message }),
      showLanBridgeHint: true,
      recoveryHint: LAN_BRIDGE_HINT,
    };
  }

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const code: ErrorTaxonomyCode = isOffline ? 'ERR-NET-002' : 'ERR-NET-001';
  const showLanBridgeHint = errorCode === 'TIMEOUT' || errorCode === 'HTTP_ERROR';
  return {
    code,
    userSafeError: toUserSafeError({ code, message }),
    showLanBridgeHint,
    ...(showLanBridgeHint ? { recoveryHint: LAN_BRIDGE_HINT } : {}),
  };
};

/** Classifies an authentication failure into `ERR-AUTH-*` or `ERR-NET-*` `UserSafeError`. */
export const mapAuthErrorToUserSafe = (err: unknown, fallbackMessage: string): MappedServerError => {
  const message = err instanceof Error && err.message ? err.message : fallbackMessage;
  const lower = message.toLowerCase();

  if (/401|unauthorized|invalid.*(password|credential|user)|expired|token/.test(lower)) {
    const code: ErrorTaxonomyCode = /expired|token/.test(lower) ? 'ERR-AUTH-001' : 'ERR-AUTH-003';
    return {
      code,
      userSafeError: toUserSafeError({ code, message }),
      showLanBridgeHint: false,
      recoveryHint: 'Verify your username and password, or use QuickConnect.',
    };
  }

  if (/403|forbidden|access denied|disabled/.test(lower)) {
    const code: ErrorTaxonomyCode = 'ERR-AUTH-002';
    return {
      code,
      userSafeError: toUserSafeError({ code, message }),
      showLanBridgeHint: false,
      recoveryHint: 'Ask your Jellyfin server administrator to grant access.',
    };
  }

  if (/failed to fetch|network|cors|mixed|timeout|abort|econnrefused/.test(lower)) {
    const code: ErrorTaxonomyCode = /cors|mixed/.test(lower) ? 'ERR-NET-003' : 'ERR-NET-001';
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
