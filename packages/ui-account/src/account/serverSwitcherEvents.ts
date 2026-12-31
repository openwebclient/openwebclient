/** Canonical custom events emitted by `SbcServerSwitcher`. */
export const SERVER_SWITCHER_EVENT = /*#__PURE__*/ Object.freeze({
  ACTION: 'sbc-server-action',
  AUTH: 'sbc-server-auth',
  ERROR_RETRY: 'sbc-server-error-retry',
  ERROR_DISMISS: 'sbc-server-error-dismiss',
} as const);

/** Canonical server management actions emitted via `sbc-server-action`. */
export const SERVER_SWITCHER_ACTION = /*#__PURE__*/ Object.freeze({
  CONNECT: 'connect',
  REMOVE: 'remove',
  ADD: 'add',
  DEMO_MODE: 'demo-mode',
} as const);

/** Canonical authentication modes emitted via `sbc-server-auth`. */
export const SERVER_AUTH_MODE = /*#__PURE__*/ Object.freeze({
  PASSWORD: 'password',
  QUICK_CONNECT_START: 'quick-connect-start',
  QUICK_CONNECT_POLL: 'quick-connect-poll',
} as const);
