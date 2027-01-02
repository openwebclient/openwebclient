---
"@openwebclient/core": patch
"@openwebclient/media-parsers": patch
---

Replace raw event channel strings, enum-bypassing literals, and loose reducer registries in `@openwebclient/core` with canonical frozen registries (`CORE_EVENT_CHANNELS`, `COMPLIANCE_GATE_KIND`, `LOG_LEVEL`, `CONSENT_CATEGORY`, `GATE_ROUTES`) and generic action-typed `createReactiveStore` options, and eliminate the stateful `/g` `.exec()` hazard in `@openwebclient/media-parsers` (`parseM3uPlaylist`).
