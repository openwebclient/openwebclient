import type { UserSafeError } from '@openwebclient/data-types/error';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy } from '../accountCopy.ts';
import { CONNECTION_STEPS } from './serverSwitcherDom.ts';
import type { ConnectionStepPhase, InlineErrorBannerState, ServerConnectionStepState } from './types.ts';

/** Ordered phase indices for stepped progress indicators. */
export const STEP_ORDER: Readonly<Record<ConnectionStepPhase, number>> = {
  disconnected: 0, probing: 1, connected: 2, authenticating: 3, authenticated: 4,
};

/** Coupled DOM target selectors shared between `serverSwitcherDom` and `SbcServerSwitcher`. */
export const SWITCHER_TARGET = {
  SERVER_REACHABILITY: '[data-bind="server-reachability"]', USER_SESSION: '[data-bind="user-session"]',
  ERROR_BANNER: '[data-slot="error-banner"]', ERROR_CODE: '[data-bind="error-code"]',
  ERROR_TITLE: '[data-bind="error-title"]', ERROR_MESSAGE: '[data-bind="error-message"]',
  ERROR_HINT: '[data-bind="error-hint"]', AUTH_SECTION: '[data-slot="auth-section"]',
  AUTH_GATE_HINT: '[data-slot="auth-gate-hint"]', AUTH_HEADING: '[data-bind="auth-heading"]',
  QC_PANEL: '[data-slot="qc-panel"]', QC_CODE: '[data-bind="qc-code"]',
  STATUS_MESSAGE: '[data-slot="status-message"]', BTN_PASSWORD_SUBMIT: '#btn-password-submit',
  BTN_QC_START: '#btn-qc-start', BTN_QC_POLL: '#btn-qc-poll',
} as const;

const AUTH_ENABLED_PHASES: ReadonlySet<ConnectionStepPhase> = new Set(['connected', 'authenticating', 'authenticated']);

/** Patch callback surface passed from `PatchableElement` subclasses. */
export interface SwitcherPatchOps {
  patchText(selector: string, text: string): void;
  patchAttr(selector: string, name: string, value: string | null): void;
}

const setBoolAttr = (ops: SwitcherPatchOps, selector: string, attr: 'hidden' | 'disabled', active: boolean): void => {
  ops.patchAttr(selector, attr, active ? '' : null);
};

/** Ensures `MockShadowRoot` in Node unit tests exposes `childNodes` for `PatchableElement.mountOnce`. */
export const ensureChildNodesCompat = (root: ShadowRoot | null): void => {
  if (!root || 'childNodes' in root) return;
  const mockRoot: { innerHTML?: string } = root;
  Object.defineProperty(root, 'childNodes', { get: () => (mockRoot.innerHTML ? [{}] : []), configurable: true });
};

/** Safely reads an attribute from the closest matching button or mock target without referencing global `Element`. */
export const findClosestAttr = (target: EventTarget | null, attr: string): string | null => {
  if (!target || typeof target !== 'object') return null;
  const match =
    'closest' in target && typeof target.closest === 'function' ? target.closest(`button[${attr}]`) : target;
  if (!match || typeof match !== 'object' || !('getAttribute' in match) || typeof match.getAttribute !== 'function') {
    return null;
  }
  const val: unknown = match.getAttribute(attr);
  return typeof val === 'string' ? val : null;
};

/** Computes accessible server-reachability and user-session badges for the stepped state machine. */
export const deriveConnectionStepDisplay = (
  state: ServerConnectionStepState,
): { readonly phase: ConnectionStepPhase; readonly serverBadge: string; readonly authBadge: string } => {
  const label = state.serverName || state.serverUrl || 'Server';
  const latency = typeof state.latencyMs === 'number' ? ` (${state.latencyMs}ms)` : '';
  const signedOut = resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_SESSION_SIGNED_OUT);

  const badges: Record<ConnectionStepPhase, readonly [string, string]> = {
    disconnected: [resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_STATUS_DISCONNECTED), signedOut],
    probing: [`Server: Probing ${label}…`, signedOut],
    connected: [`Server: Connected (${label})${latency}`, signedOut],
    authenticating: [`Server: Connected (${label})`, 'Session: Authenticating…'],
    authenticated: [`Server: Connected (${label})`, `Signed In as ${state.username || 'User'}`],
  };

  const [serverBadge, authBadge] = badges[state.phase] ?? badges.disconnected;
  return { phase: state.phase, serverBadge, authBadge };
};

/** Patches the stepped connection progress bar and reachability/session badges in-place. */
export const patchStepHeaderNodes = (ops: SwitcherPatchOps, state: ServerConnectionStepState): void => {
  const stepDisplay = deriveConnectionStepDisplay(state);
  const currentIdx = STEP_ORDER[stepDisplay.phase];
  for (const step of CONNECTION_STEPS) {
    const idx = STEP_ORDER[step.id];
    ops.patchAttr(`[data-step-pill="${step.id}"]`, 'data-step-state', idx < currentIdx ? 'done' : idx === currentIdx ? 'active' : 'idle');
  }
  ops.patchText(SWITCHER_TARGET.SERVER_REACHABILITY, stepDisplay.serverBadge);
  ops.patchText(SWITCHER_TARGET.USER_SESSION, stepDisplay.authBadge);
};

/** Patches the inline `ERR-AUTH-*` / `ERR-NET-*` error banner in-place. */
export const patchErrorBannerNodes = (
  ops: SwitcherPatchOps,
  input: InlineErrorBannerState | UserSafeError | null | undefined,
): void => {
  if (!input) {
    setBoolAttr(ops, SWITCHER_TARGET.ERROR_BANNER, 'hidden', true);
    return;
  }
  const isWrapped = 'error' in input;
  const err = isWrapped ? input.error : input;
  const showLanHint = isWrapped ? Boolean(input.showLanBridgeHint || input.recoveryHint) : err.code.startsWith('ERR-NET-');
  const hint = isWrapped && input.recoveryHint
    ? input.recoveryHint
    : showLanHint ? resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_LAN_HINT) : '';

  setBoolAttr(ops, SWITCHER_TARGET.ERROR_BANNER, 'hidden', false);
  ops.patchAttr(SWITCHER_TARGET.ERROR_BANNER, 'data-severity', err.severity);
  for (const [sel, text] of [
    [SWITCHER_TARGET.ERROR_CODE, err.code],
    [SWITCHER_TARGET.ERROR_TITLE, err.title],
    [SWITCHER_TARGET.ERROR_MESSAGE, err.message],
    [SWITCHER_TARGET.ERROR_HINT, hint],
  ] as const) {
    ops.patchText(sel, text);
  }
  setBoolAttr(ops, SWITCHER_TARGET.ERROR_HINT, 'hidden', !hint);
};

/** Patches the auth form, QuickConnect controls, and status message in-place. */
export const patchAuthSectionNodes = (
  ops: SwitcherPatchOps,
  opts: {
    readonly phase: ConnectionStepPhase;
    readonly serverName: string | null;
    readonly authBusy: boolean;
    readonly quickConnectCode: string | null;
    readonly statusMessage: string;
  },
): void => {
  const canAuth = AUTH_ENABLED_PHASES.has(opts.phase);
  setBoolAttr(ops, SWITCHER_TARGET.AUTH_SECTION, 'hidden', !canAuth);
  setBoolAttr(ops, SWITCHER_TARGET.AUTH_GATE_HINT, 'hidden', canAuth);
  ops.patchText(SWITCHER_TARGET.AUTH_HEADING, `Sign In to ${opts.serverName ?? 'Jellyfin Server'}`);
  ops.patchText(
    SWITCHER_TARGET.BTN_PASSWORD_SUBMIT,
    resolveAccountCopy(opts.authBusy ? ACCOUNT_LABEL_KEY.SERVERS_SIGNING_IN_CTA : ACCOUNT_LABEL_KEY.SERVERS_SIGN_IN_CTA),
  );

  for (const sel of [SWITCHER_TARGET.BTN_PASSWORD_SUBMIT, SWITCHER_TARGET.BTN_QC_START, SWITCHER_TARGET.BTN_QC_POLL]) {
    setBoolAttr(ops, sel, 'disabled', opts.authBusy);
  }
  for (const sel of [SWITCHER_TARGET.BTN_QC_POLL, SWITCHER_TARGET.QC_PANEL]) {
    setBoolAttr(ops, sel, 'hidden', !opts.quickConnectCode);
  }

  ops.patchText(SWITCHER_TARGET.QC_CODE, opts.quickConnectCode ?? '');
  ops.patchText(SWITCHER_TARGET.STATUS_MESSAGE, opts.statusMessage);
  setBoolAttr(ops, SWITCHER_TARGET.STATUS_MESSAGE, 'hidden', !opts.statusMessage);
};
