# @openwebclient/ui-kit

## 0.2.4

### Patch Changes

- 2e26fee: Add `/servers` and `/auth` route icons plus `iconSvg` override on `SideNavItem`, fix undefined `--sbc-primary-strong` hover variable in account menu and step-flow styles (with backwards-compatible token alias), and surface Jellyfin explicitly in Step 1 and Step 3 of the backend connection flow.
- Updated dependencies [2e26fee]
- Updated dependencies [860ae97]
- Updated dependencies [d4c02ec]
  - @openwebclient/ui-tokens@0.3.2
  - @openwebclient/data-types@0.3.5

## 0.2.3

### Patch Changes

- 9ade53e: Centralize Phase-4 canonical reader/layout defaults (`READER_DEFAULTS`, `LAYOUT_DEFAULTS`) and typed route/navigation UI copy catalogs (`routeLabels.ts`, `navCopy.ts`).

## 0.2.2

### Patch Changes

- 992b9bb: Lift `ARIA_STATE_ATTR`, `CONTENT_DETAILS_KIND`, and `CIRCUIT_STATE` literals into frozen enums with runtime type guards and deduplicate `device-profiles` context builders.

## 0.2.1

### Patch Changes

- 9412afe: Compact-world Slice 1: replace inline string unions and bare-literal guard chains in `ui-tokens`, `ui-kit`, and `ui-chrome` with frozen `Object.freeze({...} as const)` enums, derived union types, `is*` runtime guards, and canonical `SBC_EVENTS` / `SBC_DATA_ATTRS` / `KEYBOARD_KEY` / `ERROR_CODE_PREFIX` constants.
- Updated dependencies [188b91f]
- Updated dependencies [9412afe]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
- Updated dependencies [5cd53c6]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/ui-tokens@0.3.1
  - @openwebclient/primitives@0.3.0
