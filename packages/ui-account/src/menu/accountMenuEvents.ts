import { createEnumGuard, freezeEnumValues, type AccountActionKind } from '@openwebclient/data-types/account';

/** Canonical frozen event names emitted by `<sbc-account-menu>`. */
export const ACCOUNT_MENU_EVENT = /*#__PURE__*/ Object.freeze({
  ACTION: 'sbc-account-action',
  CLOSE: 'sbc-account-close',
} as const);

/** Union of canonical `<sbc-account-menu>` event names. */
export type AccountMenuEventName = (typeof ACCOUNT_MENU_EVENT)[keyof typeof ACCOUNT_MENU_EVENT];

/** Ordered canonical `<sbc-account-menu>` event names for runtime guards and validation. */
export const ACCOUNT_MENU_EVENT_NAMES: readonly AccountMenuEventName[] = freezeEnumValues(ACCOUNT_MENU_EVENT);

/** Runtime type guard checking whether an unknown value is a canonical `AccountMenuEventName`. */
export const isAccountMenuEventName = createEnumGuard(ACCOUNT_MENU_EVENT_NAMES);

/** Canonical closed-world close reasons emitted with `sbc-account-close`. */
export const ACCOUNT_MENU_CLOSE_REASON = /*#__PURE__*/ Object.freeze({
  ESCAPE: 'escape',
  OUTSIDE: 'outside',
  ACTION: 'action',
} as const);

/** Union of canonical `AccountMenuCloseReason` values. */
export type AccountMenuCloseReason = (typeof ACCOUNT_MENU_CLOSE_REASON)[keyof typeof ACCOUNT_MENU_CLOSE_REASON];

/** Ordered canonical `<sbc-account-menu>` close reasons for runtime guards and validation. */
export const ACCOUNT_MENU_CLOSE_REASONS: readonly AccountMenuCloseReason[] = freezeEnumValues(ACCOUNT_MENU_CLOSE_REASON);

/** Runtime type guard checking whether an unknown value is a canonical `AccountMenuCloseReason`. */
export const isAccountMenuCloseReason = createEnumGuard(ACCOUNT_MENU_CLOSE_REASONS);

/** Canonical host attributes observed by `<sbc-account-menu>`. */
export const ACCOUNT_MENU_ATTR = /*#__PURE__*/ Object.freeze({
  OPEN: 'open',
} as const);

/** Union of canonical `<sbc-account-menu>` host attribute names. */
export type AccountMenuAttr = (typeof ACCOUNT_MENU_ATTR)[keyof typeof ACCOUNT_MENU_ATTR];

/** Ordered canonical `<sbc-account-menu>` host attribute names for runtime guards and validation. */
export const ACCOUNT_MENU_ATTRS: readonly AccountMenuAttr[] = freezeEnumValues(ACCOUNT_MENU_ATTR);

/** Runtime type guard checking whether an unknown value is a canonical `AccountMenuAttr`. */
export const isAccountMenuAttr = createEnumGuard(ACCOUNT_MENU_ATTRS);

/** Detail payload emitted with `sbc-account-action`. */
export interface AccountMenuActionDetail {
  readonly kind: AccountActionKind;
  readonly targetPath?: string;
  readonly profileId?: string;
}
