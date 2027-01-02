---
'@openwebclient/backend-contract': patch
'@openwebclient/backend-jellyfin': patch
'@openwebclient/backend-ott': patch
'@openwebclient/core': patch
'@openwebclient/data-types': patch
'@openwebclient/device-profiles': patch
'@openwebclient/media-core': patch
'@openwebclient/middleware': patch
'@openwebclient/playback-driver-shaka': patch
'@openwebclient/playback-driver-tizen': patch
'@openwebclient/playback-drm': patch
'@openwebclient/primitives': patch
---

Deduplicate cross-package seam enums/unions (`DvrTimerStatus`, `CLIENT_CLASSES`/`DeployedDevice`/`DRM`/`FetchDeviceInfoStatus`, `DRM_KEY_SYSTEMS`, `CANONICAL_BACKEND_ENVS`/`CANONICAL_CLIENT_ENVS`/`BACKEND_ENV_LEVELS`, `TRANSPORT_MODE`), hoist `DEFAULT_MAX_BITRATE_KBPS` (`12000`) and `DEPLOYED_DEVICE.DESKTOP_WEB` (`"desktop-web"`), and clear `RFC-001-TOTAL-COUPLED-REGISTRIES` findings across `core`, `media-core`, and `playback-driver-tizen`.
