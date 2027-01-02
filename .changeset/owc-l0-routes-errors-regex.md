---
"@openwebclient/data-types": patch
"@openwebclient/core": patch
"@openwebclient/app-kit": patch
"@openwebclient/client-env-config": patch
"@openwebclient/middleware": patch
"@openwebclient/playback-drm": patch
"@openwebclient/media-core": patch
"@openwebclient/media-parsers": patch
"@openwebclient/backend-jellyfin": patch
---

Hoist shared gate/core route paths (`CORE_GATE_ROUTE_PATH`) and HTTP URL regex helpers into `@openwebclient/data-types`, couple unlinked error-code families (`ClientEnvConfigErrorCode`, `MEDIA_ERROR_CODE`, `APP_KIT_ERROR_CODE`, `DRM_ERROR_CODES`, `GatewayRouteErrorCode`, `ServerProbeErrorCode`) to exhaustive descriptor registries, and deduplicate repeated regexes across `app-kit`, `media-parsers`, `media-core`, and `backend-jellyfin`.
