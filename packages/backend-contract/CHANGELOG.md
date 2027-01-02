# @openwebclient/backend-contract

## 0.2.4

### Patch Changes

- 860ae97: Preserve `seriesId`/`seasonId`/`seriesName`/`seasonName` on `MediaItem`, disable unintended subtitle burn-in on Jellyfin `PlaybackInfo`, parallelize skip-segment fetching, and strip `audio-`/`sub-` prefixes in `parseStreamIndex`.
- Updated dependencies [860ae97]
- Updated dependencies [d4c02ec]
  - @openwebclient/data-types@0.3.5

## 0.2.3

### Patch Changes

- b15468b: Deduplicate cross-package seam enums/unions (`DvrTimerStatus`, `CLIENT_CLASSES`/`DeployedDevice`/`DRM`/`FetchDeviceInfoStatus`, `DRM_KEY_SYSTEMS`, `CANONICAL_BACKEND_ENVS`/`CANONICAL_CLIENT_ENVS`/`BACKEND_ENV_LEVELS`, `TRANSPORT_MODE`), hoist `DEFAULT_MAX_BITRATE_KBPS` (`12000`) and `DEPLOYED_DEVICE.DESKTOP_WEB` (`"desktop-web"`), and clear `RFC-001-TOTAL-COUPLED-REGISTRIES` findings across `core`, `media-core`, and `playback-driver-tizen`.
- Updated dependencies [b15468b]
  - @openwebclient/data-types@0.3.2
  - @openwebclient/primitives@0.3.1

## 0.2.2

### Patch Changes

- 639a6c3: Phase-3 L0 lifts for backend packages: deduplicate the 20-key `providerCapabilities` shape via `resolveProviderCapabilities`, lift streaming strategy format discriminants into frozen `STREAMING_FORMAT` + `isStreamingFormat` guard, and narrow open `Record<string, unknown>` hotspots in `adminAndMetadata.ts`.

## 0.2.1

### Patch Changes

- Updated dependencies [188b91f]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/primitives@0.3.0
