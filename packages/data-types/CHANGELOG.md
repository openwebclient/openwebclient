# @openwebclient/data-types

## 0.3.5

### Patch Changes

- 860ae97: Preserve `seriesId`/`seasonId`/`seriesName`/`seasonName` on `MediaItem`, disable unintended subtitle burn-in on Jellyfin `PlaybackInfo`, parallelize skip-segment fetching, and strip `audio-`/`sub-` prefixes in `parseStreamIndex`.
- d4c02ec: Hoist shared `KEYBOARD_KEY` into `@openwebclient/data-types/keyboard` and extract frozen DOM selector, shortcut key, and event constant maps across `ui-player` and `workbench`.

## 0.3.4

### Patch Changes

- e75c666: Hoist shared gate/core route paths (`CORE_GATE_ROUTE_PATH`) and HTTP URL regex helpers into `@openwebclient/data-types`, couple unlinked error-code families (`ClientEnvConfigErrorCode`, `MEDIA_ERROR_CODE`, `APP_KIT_ERROR_CODE`, `DRM_ERROR_CODES`, `GatewayRouteErrorCode`, `ServerProbeErrorCode`) to exhaustive descriptor registries, and deduplicate repeated regexes across `app-kit`, `media-parsers`, `media-core`, and `backend-jellyfin`.

## 0.3.3

### Patch Changes

- 1aaaf17: Hoist `COMPLIANCE_GATE_KIND` into `@openwebclient/data-types`, convert bare string map keys to computed `[ENUM.KEY]` property keys across routing/account/workbench, and extract `@openwebclient/ui-chrome` inline UI copy into frozen `*_LABEL_KEY` catalogs with unit tests.

## 0.3.2

### Patch Changes

- b15468b: Deduplicate cross-package seam enums/unions (`DvrTimerStatus`, `CLIENT_CLASSES`/`DeployedDevice`/`DRM`/`FetchDeviceInfoStatus`, `DRM_KEY_SYSTEMS`, `CANONICAL_BACKEND_ENVS`/`CANONICAL_CLIENT_ENVS`/`BACKEND_ENV_LEVELS`, `TRANSPORT_MODE`), hoist `DEFAULT_MAX_BITRATE_KBPS` (`12000`) and `DEPLOYED_DEVICE.DESKTOP_WEB` (`"desktop-web"`), and clear `RFC-001-TOTAL-COUPLED-REGISTRIES` findings across `core`, `media-core`, and `playback-driver-tizen`.

## 0.3.1

### Patch Changes

- afc6b84: Extract residual closed-world enum-objects (`PlayItemSource`, `DownloadItemSource`, `CatalogCategoryId`), typed watcher/SyncPlay event registries, and `SbcAuthGate` UI copy into `accountCopy.ts`.

## 0.3.0

### Minor Changes

- 188b91f: Export `createPlayerTrackBridge` / `PLAYER_TRACK_KIND` from `@openwebclient/app-kit/player` and `IMAGE_SUBTITLE_CODECS` / `isImageSubtitleCodec` from `@openwebclient/data-types`.
- 2661d9a: Lift `IMAGE_SUBTITLE_CODECS` / `isImageSubtitleCodec` into `@openwebclient/data-types` (re-exported from `@openwebclient/backend-jellyfin`) and lift `createPlayerTrackBridge` / `PLAYER_TRACK_KIND` into `@openwebclient/app-kit/player`.
- 8da6dfd: Lift closed-world L0 string-literal unions into frozen `as const` enum-objects with `isX` runtime guards in `@openwebclient/data-types` and `@openwebclient/primitives`.
