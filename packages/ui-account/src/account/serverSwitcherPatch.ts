import type { UserSafeError } from '@openwebclient/data-types/error';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy } from '../accountCopy.ts';
import { CONNECTION_STEPS } from './serverSwitcherDom.ts';
import type {
  ConnectionStepPhase,
  InlineErrorBannerState,
  ServerConnectionStepState,
} from './types.ts';

/** Ordered phase indices for stepped progress indicators. */
export const STEP_ORDER: Readonly<Record<ConnectionStepPhase, number>> = {
  disconnected: 0,
  probing: 1,
  connected: 2,
  authenticating: 3,
  authenticated: 4,
};

/** Patch callback surface passed from `PatchableElement` subclasses. */
export interface SwitcherPatchOps {
  patchText(selector: string, text: string): void;
  patchAttr(selector: string, name: string, value: string | null): void;
}

/** Ensures `MockShadowRoot` in Node unit tests exposes `childNodes` for `PatchableElement.mountOnce`. */
export const ensureChildNodesCompat = (root: ShadowRoot | null): void => {
  if (!root) return;
  const mockRoot: { innerHTML?: string } = root;
  if ('childNodes' in root) return;
  Object.defineProperty(root, 'childNodes', { get: () => (mockRoot.innerHTML ? [{}] : []), configurable: true });
};

/** Safely reads an attribute from the closest matching button or mock target without referencing global `Element`. */
export const findClosestAttr = (target: EventTarget | null, attr: string): string | null => {
  if (!target || typeof target !== 'object') return null;

  if ('closest' in target && typeof target.closest === 'function') {
    const matched: unknown = target.closest(`button[${attr}]`);
    if (matched && typeof matched === 'object' && 'getAttribute' in matched && typeof matched.getAttribute === 'function') {
      const val: unknown = matched.getAttribute(attr);
      return typeof val === 'string' ? val : null;
    }
  }

  if ('getAttribute' in target && typeof target.getAttribute === 'function') {
    const val: unknown = target.getAttribute(attr);
    return typeof val === 'string' ? val : null;
  }

  return null;
};

/** Computes accessible server-reachability and user-session badges for the stepped state machine. */
export const deriveConnectionStepDisplay = (
  state: ServerConnectionStepState,
): { readonly phase: ConnectionStepPhase; readonly serverBadge: string; readonly authBadge: string } => {
  const serverLabel = state.serverName || state.serverUrl || 'Server';
  const latencySuffix = typeof state.latencyMs === 'number' ? ` (${state.latencyMs}ms)` : '';

  switch (state.phase) {
    case 'probing':
      return { phase: 'probing', serverBadge: `Server: Probing ${serverLabel}…`, authBadge: resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_SESSION_SIGNED_OUT) };
    case 'connected':
      return { phase: 'connected', serverBadge: `Server: Connected (${serverLabel})${latencySuffix}`, authBadge: resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_SESSION_SIGNED_OUT) };
    case 'authenticating':
      return { phase: 'authenticating', serverBadge: `Server: Connected (${serverLabel})`, authBadge: 'Session: Authenticating…' };
    case 'authenticated':
      return { phase: 'authenticated', serverBadge: `Server: Connected (${serverLabel})`, authBadge: `Signed In as ${state.username || 'User'}` };
    case 'disconnected':
    default:
      return { phase: 'disconnected', serverBadge: resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_STATUS_DISCONNECTED), authBadge: resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_SESSION_SIGNED_OUT) };
  }
};

/** Patches the stepped connection progress bar and reachability/session badges in-place. */
export const patchStepHeaderNodes = (ops: SwitcherPatchOps, state: ServerConnectionStepState): void => {
  const stepDisplay = deriveConnectionStepDisplay(state);
  const currentIdx = STEP_ORDER[stepDisplay.phase];

  for (const step of CONNECTION_STEPS) {
    const idx = STEP_ORDER[step.id];
    const pillState = idx < currentIdx ? 'done' : idx === currentIdx ? 'active' : 'idle';
    ops.patchAttr(`[data-step-pill="${step.id}"]`, 'data-step-state', pillState);
  }

  ops.patchText('[data-bind="server-reachability"]', stepDisplay.serverBadge);
  ops.patchText('[data-bind="user-session"]', stepDisplay.authBadge);
};

/** Patches the inline `ERR-AUTH-*` / `ERR-NET-*` error banner in-place. */
export const patchErrorBannerNodes = (
  ops: SwitcherPatchOps,
  input: InlineErrorBannerState | UserSafeError | null | undefined,
): void => {
  if (!input) {
    ops.patchAttr('[data-slot="error-banner"]', 'hidden', '');
    return;
  }

  const isWrapped = 'error' in input;
  const err = isWrapped ? input.error : input;
  const showLanHint = isWrapped
    ? Boolean(input.showLanBridgeHint || input.recoveryHint)
    : err.code.startsWith('ERR-NET-');
  const hint = isWrapped && input.recoveryHint
    ? input.recoveryHint
    : showLanHint
      ? resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_LAN_HINT)
      : '';

  ops.patchAttr('[data-slot="error-banner"]', 'hidden', null);
  ops.patchAttr('[data-slot="error-banner"]', 'data-severity', err.severity);
  ops.patchText('[data-bind="error-code"]', err.code);
  ops.patchText('[data-bind="error-title"]', err.title);

  ops.patchText('[data-bind="error-message"]', err.message);
  ops.patchText('[data-bind="error-hint"]', hint);
  ops.patchAttr('[data-bind="error-hint"]', 'hidden', hint ? null : '');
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
  const canAuthenticate =
    opts.phase === 'connected' || opts.phase === 'authenticating' || opts.phase === 'authenticated';
  ops.patchAttr('[data-slot="auth-section"]', 'hidden', canAuthenticate ? null : '');
  ops.patchAttr('[data-slot="auth-gate-hint"]', 'hidden', canAuthenticate ? '' : null);

  ops.patchText('[data-bind="auth-heading"]', `Sign In to ${opts.serverName ?? 'Jellyfin Server'}`);
  ops.patchText('#btn-password-submit', resolveAccountCopy(opts.authBusy ? ACCOUNT_LABEL_KEY.SERVERS_SIGNING_IN_CTA : ACCOUNT_LABEL_KEY.SERVERS_SIGN_IN_CTA));
  ops.patchAttr('#btn-password-submit', 'disabled', opts.authBusy ? '' : null);
  ops.patchAttr('#btn-qc-start', 'disabled', opts.authBusy ? '' : null);

  ops.patchAttr('#btn-qc-poll', 'disabled', opts.authBusy ? '' : null);
  ops.patchAttr('#btn-qc-poll', 'hidden', opts.quickConnectCode ? null : '');
  ops.patchAttr('[data-slot="qc-panel"]', 'hidden', opts.quickConnectCode ? null : '');
  ops.patchText('[data-bind="qc-code"]', opts.quickConnectCode ?? '');

  ops.patchText('[data-slot="status-message"]', opts.statusMessage);
  ops.patchAttr('[data-slot="status-message"]', 'hidden', opts.statusMessage ? null : '');
};
