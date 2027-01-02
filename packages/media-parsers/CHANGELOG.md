# @openwebclient/media-parsers

## 0.1.7

### Patch Changes

- db75449: Compact subtitle parser format/style registries and server switcher DOM patch target descriptors.

## 0.1.6

### Patch Changes

- e75c666: Hoist shared gate/core route paths (`CORE_GATE_ROUTE_PATH`) and HTTP URL regex helpers into `@openwebclient/data-types`, couple unlinked error-code families (`ClientEnvConfigErrorCode`, `MEDIA_ERROR_CODE`, `APP_KIT_ERROR_CODE`, `DRM_ERROR_CODES`, `GatewayRouteErrorCode`, `ServerProbeErrorCode`) to exhaustive descriptor registries, and deduplicate repeated regexes across `app-kit`, `media-parsers`, `media-core`, and `backend-jellyfin`.
- Updated dependencies [e75c666]
  - @openwebclient/data-types@0.3.4

## 0.1.5

### Patch Changes

- 6fbe455: Replace remaining raw analytics tracking, compliance gate route, and deep-link gate literals in `@openwebclient/core` with frozen `ANALYTICS_TRACK_EVENTS`, `COMPLIANCE_GATE_ROUTES`, and `DEEP_LINK_GATE_KIND` constants, and restore named `ATTR_RE` constant passed to `matchAll(ATTR_RE)` in `@openwebclient/media-parsers`.
- 4e13dc4: Replace raw event channel strings, enum-bypassing literals, and loose reducer registries in `@openwebclient/core` with canonical frozen registries (`CORE_EVENT_CHANNELS`, `COMPLIANCE_GATE_KIND`, `LOG_LEVEL`, `CONSENT_CATEGORY`, `GATE_ROUTES`) and generic action-typed `createReactiveStore` options, and eliminate the stateful `/g` `.exec()` hazard in `@openwebclient/media-parsers` (`parseM3uPlaylist`).
- Updated dependencies [1aaaf17]
  - @openwebclient/data-types@0.3.3

## 0.1.4

### Patch Changes

- Updated dependencies [188b91f]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
  - @openwebclient/data-types@0.3.0
