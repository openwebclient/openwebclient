import type { AccountActionKind } from '@openwebclient/data-types/account';

/** Canonical frozen event names emitted by `<sbc-account-menu>`. */
export const ACCOUNT_MENU_EVENT = /*#__PURE__*/ Object.freeze({
  ACTION: 'sbc-account-action',
  CLOSE: 'sbc-account-close',
} as const);

/** Union of canonical `<sbc-account-menu>` event names. */
export type AccountMenuEventName = (typeof ACCOUNT_MENU_EVENT)[keyof typeof ACCOUNT_MENU_EVENT];

/** Detail payload emitted with `sbc-account-action`. */
export interface AccountMenuActionDetail {
  readonly kind: AccountActionKind;
  readonly targetPath?: string;
  readonly profileId?: string;
}
