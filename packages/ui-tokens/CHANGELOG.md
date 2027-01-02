# @openwebclient/ui-tokens

## 0.3.2

### Patch Changes

- 2e26fee: Add `/servers` and `/auth` route icons plus `iconSvg` override on `SideNavItem`, fix undefined `--sbc-primary-strong` hover variable in account menu and step-flow styles (with backwards-compatible token alias), and surface Jellyfin explicitly in Step 1 and Step 3 of the backend connection flow.

## 0.3.1

### Patch Changes

- 9412afe: Compact-world Slice 1: replace inline string unions and bare-literal guard chains in `ui-tokens`, `ui-kit`, and `ui-chrome` with frozen `Object.freeze({...} as const)` enums, derived union types, `is*` runtime guards, and canonical `SBC_EVENTS` / `SBC_DATA_ATTRS` / `KEYBOARD_KEY` / `ERROR_CODE_PREFIX` constants.
- 5cd53c6: Lift repeated L0 discriminants into frozen enums with derived union types and runtime `is*` guards across `ui-tokens`, `core`, and `platform`.
