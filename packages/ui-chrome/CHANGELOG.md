# @openwebclient/ui-chrome

## 0.3.3

### Patch Changes

- 1aaaf17: Hoist `COMPLIANCE_GATE_KIND` into `@openwebclient/data-types`, convert bare string map keys to computed `[ENUM.KEY]` property keys across routing/account/workbench, and extract `@openwebclient/ui-chrome` inline UI copy into frozen `*_LABEL_KEY` catalogs with unit tests.
- Updated dependencies [1aaaf17]
  - @openwebclient/data-types@0.3.3

## 0.3.2

### Patch Changes

- 9ade53e: Centralize Phase-4 canonical reader/layout defaults (`READER_DEFAULTS`, `LAYOUT_DEFAULTS`) and typed route/navigation UI copy catalogs (`routeLabels.ts`, `navCopy.ts`).
- Updated dependencies [9ade53e]
  - @openwebclient/ui-kit@0.2.3

## 0.3.1

### Patch Changes

- 9412afe: Compact-world Slice 1: replace inline string unions and bare-literal guard chains in `ui-tokens`, `ui-kit`, and `ui-chrome` with frozen `Object.freeze({...} as const)` enums, derived union types, `is*` runtime guards, and canonical `SBC_EVENTS` / `SBC_DATA_ATTRS` / `KEYBOARD_KEY` / `ERROR_CODE_PREFIX` constants.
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
