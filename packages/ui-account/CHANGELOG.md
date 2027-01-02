# @openwebclient/ui-account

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
