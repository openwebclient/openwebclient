# @openwebclient/middleware

## 0.1.7

### Patch Changes

- e75c666: Hoist shared gate/core route paths (`CORE_GATE_ROUTE_PATH`) and HTTP URL regex helpers into `@openwebclient/data-types`, couple unlinked error-code families (`ClientEnvConfigErrorCode`, `MEDIA_ERROR_CODE`, `APP_KIT_ERROR_CODE`, `DRM_ERROR_CODES`, `GatewayRouteErrorCode`, `ServerProbeErrorCode`) to exhaustive descriptor registries, and deduplicate repeated regexes across `app-kit`, `media-parsers`, `media-core`, and `backend-jellyfin`.
- Updated dependencies [e75c666]
  - @openwebclient/data-types@0.3.4

## 0.1.6

### Patch Changes

- b15468b: Deduplicate cross-package seam enums/unions (`DvrTimerStatus`, `CLIENT_CLASSES`/`DeployedDevice`/`DRM`/`FetchDeviceInfoStatus`, `DRM_KEY_SYSTEMS`, `CANONICAL_BACKEND_ENVS`/`CANONICAL_CLIENT_ENVS`/`BACKEND_ENV_LEVELS`, `TRANSPORT_MODE`), hoist `DEFAULT_MAX_BITRATE_KBPS` (`12000`) and `DEPLOYED_DEVICE.DESKTOP_WEB` (`"desktop-web"`), and clear `RFC-001-TOTAL-COUPLED-REGISTRIES` findings across `core`, `media-core`, and `playback-driver-tizen`.
- Updated dependencies [b15468b]
  - @openwebclient/data-types@0.3.2

## 0.1.5

### Patch Changes

- 992b9bb: Lift `ARIA_STATE_ATTR`, `CONTENT_DETAILS_KIND`, and `CIRCUIT_STATE` literals into frozen enums with runtime type guards and deduplicate `device-profiles` context builders.
