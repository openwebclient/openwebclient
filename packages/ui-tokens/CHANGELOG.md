# @openwebclient/ui-tokens

## 0.3.1

### Patch Changes

- 9412afe: Compact-world Slice 1: replace inline string unions and bare-literal guard chains in `ui-tokens`, `ui-kit`, and `ui-chrome` with frozen `Object.freeze({...} as const)` enums, derived union types, `is*` runtime guards, and canonical `SBC_EVENTS` / `SBC_DATA_ATTRS` / `KEYBOARD_KEY` / `ERROR_CODE_PREFIX` constants.
- 5cd53c6: Lift repeated L0 discriminants into frozen enums with derived union types and runtime `is*` guards across `ui-tokens`, `core`, and `platform`.
