export {
  BEX_ERROR_CODES,
  extractSecurityErrorCode,
  isReplayRevokedEnvelope,
  isTransientAuthStatus,
  mapBexUiGate,
  mapPlaybackAuthorization,
  parseZeroTrustSession,
} from './bexGateMapper.ts';
export { createSecurityPlaneClient } from './securityPlaneClient.ts';
export type {
  BexErrorCode,
  BexGateAction,
  BexUiGateState,
  PlaybackAuthorizationResult,
  SecurityPlaneApproveRequest,
  SecurityPlaneClient,
  SecurityPlaneClientOptions,
  SecurityPlaneEntitlements,
  SecurityPlaneEnvelope,
  SecurityPlanePlaybackRequest,
  ZeroTrustSession,
} from './types.ts';
