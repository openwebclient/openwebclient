import type { BackendCapabilities } from '@openwebclient/data-types/backend';
import { createCapabilityMap } from './contract.ts';

/** Canonical Jellyfin server capability flags shared across adapters and environment configs. */
export const JELLYFIN_CAPABILITIES: BackendCapabilities = /*#__PURE__*/ createCapabilityMap({
  emailPasswordAuth: true,
  devicePinAuth: false,
  qrPairing: true,
  quickConnect: true,
  multiProfile: false,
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

/** Canonical Streaming OTT backend capability flags shared across adapters and environment configs. */
export const STREAMING_OTT_CAPABILITIES: BackendCapabilities = /*#__PURE__*/ createCapabilityMap({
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
