---
"@openwebclient/ui-tokens": patch
"@openwebclient/ui-kit": patch
"@openwebclient/ui-chrome": patch
---

Compact-world Slice 1: replace inline string unions and bare-literal guard chains in `ui-tokens`, `ui-kit`, and `ui-chrome` with frozen `Object.freeze({...} as const)` enums, derived union types, `is*` runtime guards, and canonical `SBC_EVENTS` / `SBC_DATA_ATTRS` / `KEYBOARD_KEY` / `ERROR_CODE_PREFIX` constants.
