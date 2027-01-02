---
"@openwebclient/core": patch
"@openwebclient/media-parsers": patch
---

Replace remaining raw analytics tracking, compliance gate route, and deep-link gate literals in `@openwebclient/core` with frozen `ANALYTICS_TRACK_EVENTS`, `COMPLIANCE_GATE_ROUTES`, and `DEEP_LINK_GATE_KIND` constants, and restore named `ATTR_RE` constant passed to `matchAll(ATTR_RE)` in `@openwebclient/media-parsers`.
