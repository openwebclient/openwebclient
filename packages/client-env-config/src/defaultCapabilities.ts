import { createCapabilityMap } from '@openwebclient/backend-contract/contract';
import type { BackendCapabilities } from '@openwebclient/backend-contract/types';

/** Default Jellyfin provider capability flags matching `@openwebclient/backend-jellyfin`. */
export const DEFAULT_JELLYFIN_ENV_CAPABILITIES: BackendCapabilities = /*#__PURE__*/ createCapabilityMap({
  emailPasswordAuth: true,
  devicePinAuth: false,
  qrPairing: false,
  quickConnect: true,
  multiProfile: true,
  multiLibrary: true,
  directPlayTranscode: true,
  liveTvEpg: true,
  dvrTimers: true,
  syncPlay: true,
  remoteCast: true,
  offlineDownloads: true,
  audioQueue: true,
  collections: true,
  playlists: true,
  concurrentStreamLease: false,
  adBreaks: false,
  markPlayed: true,
  reviewsAndRatings: false,
  serverAdmin: true,
});

/** Default Streaming OTT provider capability flags matching `@openwebclient/backend-ott`. */
export const DEFAULT_OTT_ENV_CAPABILITIES: BackendCapabilities = /*#__PURE__*/ createCapabilityMap({
  emailPasswordAuth: true,
  devicePinAuth: true,
  qrPairing: true,
  quickConnect: false,
  multiProfile: true,
  multiLibrary: false,
  directPlayTranscode: false,
  liveTvEpg: true,
  dvrTimers: false,
  syncPlay: false,
  remoteCast: false,
  offlineDownloads: true,
  audioQueue: false,
  collections: true,
  playlists: true,
  concurrentStreamLease: true,
  adBreaks: true,
  markPlayed: true,
  reviewsAndRatings: true,
  serverAdmin: false,
});
