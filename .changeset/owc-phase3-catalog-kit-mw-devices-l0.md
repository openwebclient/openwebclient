---
"@openwebclient/device-profiles": patch
"@openwebclient/middleware": patch
"@openwebclient/ui-catalog": patch
"@openwebclient/ui-kit": patch
---

Lift `ARIA_STATE_ATTR`, `CONTENT_DETAILS_KIND`, and `CIRCUIT_STATE` literals into frozen enums with runtime type guards and deduplicate `device-profiles` context builders.
