export { DRM_KEY_SYSTEMS, detectClockSkewMs } from './licenseExchange.ts';
export { createDrmController } from './createDrmController.ts';
export {
  createFairPlayController,
  createOfflineLicenseManager,
  extractFairPlayContentId,
  resolveHdcpResolutionCap,
  type FairPlayController,
  type FairPlayFetchLike,
  type HdcpResolutionCap,
  type HdcpVersion,
  type OfflineLicenseManager,
  type OfflineLicenseRecord,
} from './fairPlayController.ts';
export type {
  CodedError,
  DrmFetchLike,
  DrmKeySessionLike,
  DrmNavigatorLike,
  MediaKeysLike,
  MediaKeySystemAccessLike,
} from './types.ts';
