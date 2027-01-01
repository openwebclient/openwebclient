/** Canonical CustomEvent names emitted by `@openwebclient/ui-kit` components. */
export const UI_KIT_EVENTS = /*#__PURE__*/ Object.freeze({
  ACTIVATE: 'sbc-activate',
  AUDIT_CLEAR: 'sbc-audit-clear',
  CANCEL: 'sbc-cancel',
  CARD_SELECT: 'sbc-card-select',
  COLD_START_RUN: 'sbc-cold-start-run',
  COLD_START_STEP: 'sbc-cold-start-step',
  COLD_START_TOGGLE: 'sbc-cold-start-toggle',
  COMPONENT_KILLED: 'sbc-component-killed',
  CONFIRM: 'sbc-confirm',
  DISMISS_NOTIFICATION: 'sbc-dismiss-notification',
  EMPTY_ACTION: 'sbc-empty-action',
  KEY_PRESS: 'sbc-key-press',
  MODAL_ACTION: 'sbc-modal-action',
  NAV_TOGGLE: 'sbc-nav-toggle',
  NAV_UTILITY: 'sbc-nav-utility',
  NAVIGATE: 'sbc-navigate',
  PAGE_CHANGE: 'sbc-page-change',
  PROFILE_MENU_TOGGLE: 'sbc-profile-menu-toggle',
  SELECT_ITEM: 'sbc-select-item',
  SLIDER_CHANGE: 'sbc-slider-change',
  SLIDER_INPUT: 'sbc-slider-input',
} as const);

/** Union of canonical `@openwebclient/ui-kit` CustomEvent names. */
export type UiKitEventName = (typeof UI_KIT_EVENTS)[keyof typeof UI_KIT_EVENTS];

/** Canonical W3C `KeyboardEvent.key` values used for keyboard and 10-foot LRUD navigation. */
export const KEYBOARD_KEY = /*#__PURE__*/ Object.freeze({
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  ARROW_UP: 'ArrowUp',
  END: 'End',
  ENTER: 'Enter',
  ESCAPE: 'Escape',
  HOME: 'Home',
  SPACE: ' ',
  TAB: 'Tab',
} as const);

/** Union of canonical `KEYBOARD_KEY` values. */
export type KeyboardKey = (typeof KEYBOARD_KEY)[keyof typeof KEYBOARD_KEY];

/** Canonical ARIA state attribute names managed by `@openwebclient/ui-kit` and downstream components. */
export const ARIA_STATE_ATTR = /*#__PURE__*/ Object.freeze({
  DISABLED: 'aria-disabled',
  BUSY: 'aria-busy',
  PRESSED: 'aria-pressed',
} as const);

/** Union of canonical `ARIA_STATE_ATTR` attribute names. */
export type AriaStateAttr = (typeof ARIA_STATE_ATTR)[keyof typeof ARIA_STATE_ATTR];

/** Runtime type guard verifying whether `value` is a recognized `AriaStateAttr`. */
export const isAriaStateAttr = (value: unknown): value is AriaStateAttr =>
  value === ARIA_STATE_ATTR.DISABLED ||
  value === ARIA_STATE_ATTR.BUSY ||
  value === ARIA_STATE_ATTR.PRESSED;
