# @openwebclient/ui-account

## 0.2.7

### Patch Changes

- db75449: Compact subtitle parser format/style registries and server switcher DOM patch target descriptors.

## 0.2.6

### Patch Changes

- 2e26fee: Add `/servers` and `/auth` route icons plus `iconSvg` override on `SideNavItem`, fix undefined `--sbc-primary-strong` hover variable in account menu and step-flow styles (with backwards-compatible token alias), and surface Jellyfin explicitly in Step 1 and Step 3 of the backend connection flow.
- Updated dependencies [2e26fee]
- Updated dependencies [860ae97]
- Updated dependencies [d4c02ec]
  - @openwebclient/ui-kit@0.2.4
  - @openwebclient/ui-tokens@0.3.2
  - @openwebclient/data-types@0.3.5

## 0.2.5

### Patch Changes

- 1aaaf17: Hoist `COMPLIANCE_GATE_KIND` into `@openwebclient/data-types`, convert bare string map keys to computed `[ENUM.KEY]` property keys across routing/account/workbench, and extract `@openwebclient/ui-chrome` inline UI copy into frozen `*_LABEL_KEY` catalogs with unit tests.
- Updated dependencies [6fbe455]
- Updated dependencies [1aaaf17]
- Updated dependencies [4e13dc4]
  - @openwebclient/core@0.1.20
  - @openwebclient/data-types@0.3.3

## 0.2.4

### Patch Changes

- 7315b74: Extract inline UI copy in `ui-account` and `ui-player-chrome` into typed i18n-ready copy catalogs with colocated unit tests.
- Updated dependencies [b15468b]
  - @openwebclient/core@0.1.19
  - @openwebclient/data-types@0.3.2
  - @openwebclient/primitives@0.3.1

## 0.2.3

### Patch Changes

- afc6b84: Extract residual closed-world enum-objects (`PlayItemSource`, `DownloadItemSource`, `CatalogCategoryId`), typed watcher/SyncPlay event registries, and `SbcAuthGate` UI copy into `accountCopy.ts`.
- Updated dependencies [afc6b84]
  - @openwebclient/data-types@0.3.1

## 0.2.2

### Patch Changes

- 39701dd: Extract inline UI/UX copy in `@openwebclient/ui-account` into typed i18n-ready catalogs (`accountCopy.ts` and `connectionCopy.ts`).
- Updated dependencies [9ade53e]
  - @openwebclient/ui-kit@0.2.3

## 0.2.1

### Patch Changes

- 6b9cf00: Compact-world closed-world enums, runtime guards, and protocol constant sweep across `ui-catalog`, `ui-account`, `ui-reader`, and `ui-recycler`.
- d1dc678: Lift repeated open-state, aria-disabled, theme polarity, and auto-layout discriminants in ui-chrome and ui-account to frozen enum constants with runtime guards.
- Updated dependencies [188b91f]
- Updated dependencies [9412afe]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
- Updated dependencies [5cd53c6]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/ui-tokens@0.3.1
  - @openwebclient/ui-kit@0.2.1
  - @openwebclient/primitives@0.3.0
  - @openwebclient/core@0.1.18
