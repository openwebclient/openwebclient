# @openwebclient/core

## 0.1.21

### Patch Changes

- e75c666: Hoist shared gate/core route paths (`CORE_GATE_ROUTE_PATH`) and HTTP URL regex helpers into `@openwebclient/data-types`, couple unlinked error-code families (`ClientEnvConfigErrorCode`, `MEDIA_ERROR_CODE`, `APP_KIT_ERROR_CODE`, `DRM_ERROR_CODES`, `GatewayRouteErrorCode`, `ServerProbeErrorCode`) to exhaustive descriptor registries, and deduplicate repeated regexes across `app-kit`, `media-parsers`, `media-core`, and `backend-jellyfin`.
- Updated dependencies [e75c666]
  - @openwebclient/data-types@0.3.4

## 0.1.20

### Patch Changes

- 6fbe455: Replace remaining raw analytics tracking, compliance gate route, and deep-link gate literals in `@openwebclient/core` with frozen `ANALYTICS_TRACK_EVENTS`, `COMPLIANCE_GATE_ROUTES`, and `DEEP_LINK_GATE_KIND` constants, and restore named `ATTR_RE` constant passed to `matchAll(ATTR_RE)` in `@openwebclient/media-parsers`.
- 4e13dc4: Replace raw event channel strings, enum-bypassing literals, and loose reducer registries in `@openwebclient/core` with canonical frozen registries (`CORE_EVENT_CHANNELS`, `COMPLIANCE_GATE_KIND`, `LOG_LEVEL`, `CONSENT_CATEGORY`, `GATE_ROUTES`) and generic action-typed `createReactiveStore` options, and eliminate the stateful `/g` `.exec()` hazard in `@openwebclient/media-parsers` (`parseM3uPlaylist`).
- Updated dependencies [1aaaf17]
  - @openwebclient/data-types@0.3.3

## 0.1.19

### Patch Changes

- b15468b: Deduplicate cross-package seam enums/unions (`DvrTimerStatus`, `CLIENT_CLASSES`/`DeployedDevice`/`DRM`/`FetchDeviceInfoStatus`, `DRM_KEY_SYSTEMS`, `CANONICAL_BACKEND_ENVS`/`CANONICAL_CLIENT_ENVS`/`BACKEND_ENV_LEVELS`, `TRANSPORT_MODE`), hoist `DEFAULT_MAX_BITRATE_KBPS` (`12000`) and `DEPLOYED_DEVICE.DESKTOP_WEB` (`"desktop-web"`), and clear `RFC-001-TOTAL-COUPLED-REGISTRIES` findings across `core`, `media-core`, and `playback-driver-tizen`.
- Updated dependencies [b15468b]
  - @openwebclient/data-types@0.3.2
  - @openwebclient/primitives@0.3.1

## 0.1.18

### Patch Changes

- 5cd53c6: Lift repeated L0 discriminants into frozen enums with derived union types and runtime `is*` guards across `ui-tokens`, `core`, and `platform`.
- Updated dependencies [188b91f]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/primitives@0.3.0
