---
"@openwebclient/ui-player": patch
"@openwebclient/app-kit": patch
---

Lift repeated L0 discriminants (`CAPTION_TRACK_MODE`, `PLAYER_SKIP_MODE`, `PLAYER_QUALITY_CEILING`, `CATALOG_STREAM_FORMAT`, `TRACK_TOGGLE_MODE`, and `THEME_POLARITY`) into frozen enums with runtime `is*` guards across `ui-player` and `app-kit`.
