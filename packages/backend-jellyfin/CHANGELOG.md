# @openwebclient/backend-jellyfin

## 0.2.7

### Patch Changes

- 7cb5b7e: Compact Jellyfin SyncPlay parser and device-profile prober literals into frozen domain enums and coupled descriptor registries.

## 0.2.6

### Patch Changes

- 860ae97: Preserve `seriesId`/`seasonId`/`seriesName`/`seasonName` on `MediaItem`, disable unintended subtitle burn-in on Jellyfin `PlaybackInfo`, parallelize skip-segment fetching, and strip `audio-`/`sub-` prefixes in `parseStreamIndex`.
- Updated dependencies [860ae97]
- Updated dependencies [d4c02ec]
  - @openwebclient/data-types@0.3.5
  - @openwebclient/backend-contract@0.2.4

## 0.2.5

### Patch Changes

- e75c666: Hoist shared gate/core route paths (`CORE_GATE_ROUTE_PATH`) and HTTP URL regex helpers into `@openwebclient/data-types`, couple unlinked error-code families (`ClientEnvConfigErrorCode`, `MEDIA_ERROR_CODE`, `APP_KIT_ERROR_CODE`, `DRM_ERROR_CODES`, `GatewayRouteErrorCode`, `ServerProbeErrorCode`) to exhaustive descriptor registries, and deduplicate repeated regexes across `app-kit`, `media-parsers`, `media-core`, and `backend-jellyfin`.
- Updated dependencies [e75c666]
  - @openwebclient/data-types@0.3.4

## 0.2.4

### Patch Changes

- b15468b: Deduplicate cross-package seam enums/unions (`DvrTimerStatus`, `CLIENT_CLASSES`/`DeployedDevice`/`DRM`/`FetchDeviceInfoStatus`, `DRM_KEY_SYSTEMS`, `CANONICAL_BACKEND_ENVS`/`CANONICAL_CLIENT_ENVS`/`BACKEND_ENV_LEVELS`, `TRANSPORT_MODE`), hoist `DEFAULT_MAX_BITRATE_KBPS` (`12000`) and `DEPLOYED_DEVICE.DESKTOP_WEB` (`"desktop-web"`), and clear `RFC-001-TOTAL-COUPLED-REGISTRIES` findings across `core`, `media-core`, and `playback-driver-tizen`.
- Updated dependencies [b15468b]
  - @openwebclient/backend-contract@0.2.3
  - @openwebclient/data-types@0.3.2

## 0.2.3

### Patch Changes

- afc6b84: Extract residual closed-world enum-objects (`PlayItemSource`, `DownloadItemSource`, `CatalogCategoryId`), typed watcher/SyncPlay event registries, and `SbcAuthGate` UI copy into `accountCopy.ts`.
- Updated dependencies [afc6b84]
  - @openwebclient/data-types@0.3.1

## 0.2.2

### Patch Changes

- 639a6c3: Phase-3 L0 lifts for backend packages: deduplicate the 20-key `providerCapabilities` shape via `resolveProviderCapabilities`, lift streaming strategy format discriminants into frozen `STREAMING_FORMAT` + `isStreamingFormat` guard, and narrow open `Record<string, unknown>` hotspots in `adminAndMetadata.ts`.
- Updated dependencies [639a6c3]
  - @openwebclient/backend-contract@0.2.2

## 0.2.1

### Patch Changes

- 2661d9a: Lift `IMAGE_SUBTITLE_CODECS` / `isImageSubtitleCodec` into `@openwebclient/data-types` (re-exported from `@openwebclient/backend-jellyfin`) and lift `createPlayerTrackBridge` / `PLAYER_TRACK_KIND` into `@openwebclient/app-kit/player`.
- Updated dependencies [188b91f]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/backend-contract@0.2.1
  - @openwebclient/transport@0.1.3
