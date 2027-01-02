# @openwebclient/device-profiles

## 0.2.2

### Patch Changes

- b15468b: Deduplicate cross-package seam enums/unions (`DvrTimerStatus`, `CLIENT_CLASSES`/`DeployedDevice`/`DRM`/`FetchDeviceInfoStatus`, `DRM_KEY_SYSTEMS`, `CANONICAL_BACKEND_ENVS`/`CANONICAL_CLIENT_ENVS`/`BACKEND_ENV_LEVELS`, `TRANSPORT_MODE`), hoist `DEFAULT_MAX_BITRATE_KBPS` (`12000`) and `DEPLOYED_DEVICE.DESKTOP_WEB` (`"desktop-web"`), and clear `RFC-001-TOTAL-COUPLED-REGISTRIES` findings across `core`, `media-core`, and `playback-driver-tizen`.
- Updated dependencies [b15468b]
  - @openwebclient/data-types@0.3.2

## 0.2.1

### Patch Changes

- 992b9bb: Lift `ARIA_STATE_ATTR`, `CONTENT_DETAILS_KIND`, and `CIRCUIT_STATE` literals into frozen enums with runtime type guards and deduplicate `device-profiles` context builders.

## 0.2.0

### Minor Changes

- a00cdd0: Harden Smart TV OEM mock-global test corpus, add `isDeployedDevice` / `isClientClass` runtime guards, and publish standalone OSS READMEs, 14-device capability matrix, and Smart TV maintainer outreach kit (#239).

### Patch Changes

- Updated dependencies [188b91f]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
  - @openwebclient/data-types@0.3.0
