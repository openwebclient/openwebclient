import type { BackendCapabilities } from '@openwebclient/data-types/backend';
import { createCapabilityMap } from './contract.ts';

/** Canonical Jellyfin server capability flags shared across adapters and environment configs. */
export const JELLYFIN_CAPABILITIES: BackendCapabilities = /*#__PURE__*/ createCapabilityMap({
  qrPairing: true,
  quickConnect: true,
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
  markPlayed: true,
  serverAdmin: true,
});

/** Canonical Streaming OTT backend capability flags shared across adapters and environment configs. */
export const STREAMING_OTT_CAPABILITIES: BackendCapabilities = /*#__PURE__*/ createCapabilityMap({
  devicePinAuth: true,
  qrPairing: true,
  multiProfile: true,
  liveTvEpg: true,
  offlineDownloads: true,
  collections: true,
  playlists: true,
  concurrentStreamLease: true,
  adBreaks: true,
  markPlayed: true,
  reviewsAndRatings: true,
});

/** Resolves the canonical frozen `BackendCapabilities` map for a provider flavor (`jellyfin` or `streaming-ott`). */
export const resolveProviderCapabilities = (flavor: string): Readonly<BackendCapabilities> =>
  flavor === 'jellyfin' ? JELLYFIN_CAPABILITIES : STREAMING_OTT_CAPABILITIES;
