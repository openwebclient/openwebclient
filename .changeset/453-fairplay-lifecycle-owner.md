---
'@openwebclient/playback-drm': patch
---

Avoid self-referential promise initializer in `createFairPlayController` to satisfy `@build-once-spa/governance@0.47.1` (`RFC-001-SINGLE-LIFECYCLE-OWNER`).
