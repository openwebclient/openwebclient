# @openwebclient/client-env-config

## 0.1.7

### Patch Changes

- e75c666: Hoist shared gate/core route paths (`CORE_GATE_ROUTE_PATH`) and HTTP URL regex helpers into `@openwebclient/data-types`, couple unlinked error-code families (`ClientEnvConfigErrorCode`, `MEDIA_ERROR_CODE`, `APP_KIT_ERROR_CODE`, `DRM_ERROR_CODES`, `GatewayRouteErrorCode`, `ServerProbeErrorCode`) to exhaustive descriptor registries, and deduplicate repeated regexes across `app-kit`, `media-parsers`, `media-core`, and `backend-jellyfin`.
- Updated dependencies [e75c666]
  - @openwebclient/data-types@0.3.4
  - @openwebclient/core@0.1.21

## 0.1.6

### Patch Changes

- Updated dependencies [188b91f]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
- Updated dependencies [5cd53c6]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/primitives@0.3.0
  - @openwebclient/core@0.1.18
  - @openwebclient/backend-contract@0.2.1
