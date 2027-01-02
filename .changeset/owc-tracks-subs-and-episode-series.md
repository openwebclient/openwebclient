---
"@openwebclient/data-types": patch
"@openwebclient/backend-contract": patch
"@openwebclient/backend-jellyfin": patch
"@openwebclient/app-kit": patch
---

Preserve `seriesId`/`seasonId`/`seriesName`/`seasonName` on `MediaItem`, disable unintended subtitle burn-in on Jellyfin `PlaybackInfo`, parallelize skip-segment fetching, and strip `audio-`/`sub-` prefixes in `parseStreamIndex`.
