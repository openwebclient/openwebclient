import type { AccountActionKind } from '@openwebclient/data-types/account';

/** Canonical frozen event names emitted by `<sbc-account-menu>`. */
export const ACCOUNT_MENU_EVENT = /*#__PURE__*/ Object.freeze({
  ACTION: 'sbc-account-action',
  CLOSE: 'sbc-account-close',
} as const);

/** Union of canonical `<sbc-account-menu>` event names. */
export type AccountMenuEventName = (typeof ACCOUNT_MENU_EVENT)[keyof typeof ACCOUNT_MENU_EVENT];

/** Ordered canonical `<sbc-account-menu>` event names for runtime guards and validation. */
export const ACCOUNT_MENU_EVENT_NAMES: readonly AccountMenuEventName[] = /*#__PURE__*/ Object.freeze(
  Object.values(ACCOUNT_MENU_EVENT),
);

const ACCOUNT_MENU_EVENT_NAME_SET: ReadonlySet<string> = new Set<string>(ACCOUNT_MENU_EVENT_NAMES);

/** Runtime type guard checking whether an unknown value is a canonical `AccountMenuEventName`. */
export const isAccountMenuEventName = (value: unknown): value is AccountMenuEventName =>
  typeof value === 'string' && ACCOUNT_MENU_EVENT_NAME_SET.has(value);

/** Canonical closed-world close reasons emitted with `sbc-account-close`. */
export const ACCOUNT_MENU_CLOSE_REASON = /*#__PURE__*/ Object.freeze({
  ESCAPE: 'escape',
  OUTSIDE: 'outside',
  ACTION: 'action',
} as const);

/** Union of canonical `AccountMenuCloseReason` values. */
export type AccountMenuCloseReason = (typeof ACCOUNT_MENU_CLOSE_REASON)[keyof typeof ACCOUNT_MENU_CLOSE_REASON];

/** Ordered canonical `<sbc-account-menu>` close reasons for runtime guards and validation. */
export const ACCOUNT_MENU_CLOSE_REASONS: readonly AccountMenuCloseReason[] = /*#__PURE__*/ Object.freeze(
  Object.values(ACCOUNT_MENU_CLOSE_REASON),
);

const ACCOUNT_MENU_CLOSE_REASON_SET: ReadonlySet<string> = new Set<string>(ACCOUNT_MENU_CLOSE_REASONS);

/** Runtime type guard checking whether an unknown value is a canonical `AccountMenuCloseReason`. */
export const isAccountMenuCloseReason = (value: unknown): value is AccountMenuCloseReason =>
  typeof value === 'string' && ACCOUNT_MENU_CLOSE_REASON_SET.has(value);

/** Detail payload emitted with `sbc-account-action`. */
export interface AccountMenuActionDetail {
  readonly kind: AccountActionKind;
  readonly targetPath?: string;
  readonly profileId?: string;
}
