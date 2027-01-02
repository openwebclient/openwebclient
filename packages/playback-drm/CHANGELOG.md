# @openwebclient/playback-drm

## 0.2.2

### Patch Changes

- e75c666: Hoist shared gate/core route paths (`CORE_GATE_ROUTE_PATH`) and HTTP URL regex helpers into `@openwebclient/data-types`, couple unlinked error-code families (`ClientEnvConfigErrorCode`, `MEDIA_ERROR_CODE`, `APP_KIT_ERROR_CODE`, `DRM_ERROR_CODES`, `GatewayRouteErrorCode`, `ServerProbeErrorCode`) to exhaustive descriptor registries, and deduplicate repeated regexes across `app-kit`, `media-parsers`, `media-core`, and `backend-jellyfin`.
- Updated dependencies [e75c666]
  - @openwebclient/data-types@0.3.4

## 0.2.1

### Patch Changes

- b15468b: Deduplicate cross-package seam enums/unions (`DvrTimerStatus`, `CLIENT_CLASSES`/`DeployedDevice`/`DRM`/`FetchDeviceInfoStatus`, `DRM_KEY_SYSTEMS`, `CANONICAL_BACKEND_ENVS`/`CANONICAL_CLIENT_ENVS`/`BACKEND_ENV_LEVELS`, `TRANSPORT_MODE`), hoist `DEFAULT_MAX_BITRATE_KBPS` (`12000`) and `DEPLOYED_DEVICE.DESKTOP_WEB` (`"desktop-web"`), and clear `RFC-001-TOTAL-COUPLED-REGISTRIES` findings across `core`, `media-core`, and `playback-driver-tizen`.
- Updated dependencies [b15468b]
  - @openwebclient/data-types@0.3.2
  - @openwebclient/primitives@0.3.1

## 0.2.0

### Minor Changes

- 405f901: Harden `@openwebclient/playback-drm` with frozen EME/HDCP/key-status enums and runtime guards, FairPlay `skd://` and concurrent cert-fetch coalescing, idempotent disposal, deterministic offline license pruning, 1:1 mirrored unit tests, runnable micro-benchmark, and standalone OSS README (#232).

### Patch Changes

- 115401c: Avoid self-referential promise initializer in `createFairPlayController` to satisfy `@build-once-spa/governance@0.47.1` (`RFC-001-SINGLE-LIFECYCLE-OWNER`).
- Updated dependencies [188b91f]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/primitives@0.3.0
