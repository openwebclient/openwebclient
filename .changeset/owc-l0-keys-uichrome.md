---
'@openwebclient/data-types': patch
'@openwebclient/ui-account': patch
'@openwebclient/app-kit': patch
'@openwebclient/ui-chrome': patch
---

Hoist `COMPLIANCE_GATE_KIND` into `@openwebclient/data-types`, convert bare string map keys to computed `[ENUM.KEY]` property keys across routing/account/workbench, and extract `@openwebclient/ui-chrome` inline UI copy into frozen `*_LABEL_KEY` catalogs with unit tests.
