import { escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import {
  ACCOUNT_LABEL_KEY,
  resolveAccountCopy,
  type AccountCopyTranslator,
} from '../accountCopy.ts';
import type { ConnectionStepPhase, SavedServerRecord } from './types.ts';

/** Canonical ordered phases of the stepped server connection & auth flow. */
export const CONNECTION_STEPS: ReadonlyArray<{ readonly id: ConnectionStepPhase; readonly label: string }> = [
  { id: 'disconnected', label: resolveAccountCopy(ACCOUNT_LABEL_KEY.STEP_DISCONNECTED) },
  { id: 'probing', label: resolveAccountCopy(ACCOUNT_LABEL_KEY.STEP_PROBING) },
  { id: 'connected', label: resolveAccountCopy(ACCOUNT_LABEL_KEY.STEP_CONNECTED) },
  { id: 'authenticating', label: resolveAccountCopy(ACCOUNT_LABEL_KEY.STEP_AUTHENTICATING) },
  { id: 'authenticated', label: resolveAccountCopy(ACCOUNT_LABEL_KEY.STEP_AUTHENTICATED) },
];

export const stripGatewayLabel = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  const viaIndex = trimmed.indexOf(' via ');
  return viaIndex >= 0 ? trimmed.slice(0, viaIndex).trim() : trimmed;
};

/** Static Shadow DOM shell mounted strictly once by `SbcServerSwitcher`. */
export const createServerSwitcherTemplate = (t?: AccountCopyTranslator): string => {
  const c = (key: Parameters<typeof resolveAccountCopy>[0]): string => escapeHtml(resolveAccountCopy(key, t));
  const stepPills = CONNECTION_STEPS.map(
    (step) =>
      `<span class="step-pill" data-step-pill="${step.id}" data-step-state="idle">${escapeHtml(step.label)}</span>`,
  ).join('');

  return `<section class="box" aria-label="${escapeHtml(tComponent(ACCOUNT_LABEL_KEY.SERVERS_TITLE, resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_TITLE, t)))}">
    <div class="step-header" aria-label="${c(ACCOUNT_LABEL_KEY.SERVERS_CONNECTION_STATE_ARIA)}">
      <div class="step-bar" role="status" aria-live="polite">${stepPills}</div>
      <div class="status-row">
        <span class="badge" data-bind="server-reachability">${c(ACCOUNT_LABEL_KEY.SERVERS_STATUS_DISCONNECTED)}</span>
        <span class="badge" data-bind="user-session">${c(ACCOUNT_LABEL_KEY.SERVERS_SESSION_SIGNED_OUT)}</span>
      </div>
    </div>
    <div class="error-banner" data-slot="error-banner" role="alert" hidden>
      <div class="error-head">
        <span class="error-title" data-bind="error-title"></span>
        <span class="error-code" data-bind="error-code"></span>
      </div>
      <div class="error-msg" data-bind="error-message"></div>
      <div class="error-hint" data-bind="error-hint" hidden></div>
      <div class="btn-row">
        <button type="button" id="btn-err-retry">${c(ACCOUNT_LABEL_KEY.SERVERS_RETRY_CTA)}</button>
        <button type="button" id="btn-err-dismiss">${c(ACCOUNT_LABEL_KEY.SERVERS_DISMISS_CTA)}</button>
      </div>
    </div>
    <div class="section">
      <h3 data-bind="servers-heading">${c(ACCOUNT_LABEL_KEY.SERVERS_HEADING_EMPTY)}</h3>
      <div data-slot="server-list"></div>
      <form id="add-server-form">
        <input name="serverUrl" type="url" placeholder="${c(ACCOUNT_LABEL_KEY.SERVERS_URL_PLACEHOLDER)}" required />
        <button type="submit" class="primary" id="btn-add-server">${c(ACCOUNT_LABEL_KEY.SERVERS_ADD_CTA)}</button>
      </form>
    </div>
    <div class="section muted" data-slot="auth-gate-hint">
      ${c(ACCOUNT_LABEL_KEY.SERVERS_AUTH_GATE_HINT)}
    </div>
    <div class="section" data-slot="auth-section" hidden>
      <h3 data-bind="auth-heading">${c(ACCOUNT_LABEL_KEY.SERVERS_AUTH_HEADING)}</h3>
      <form id="password-auth-form" novalidate>
        <input name="username" type="text" placeholder="${c(ACCOUNT_LABEL_KEY.SERVERS_USERNAME_PLACEHOLDER)}" aria-required="true" />
        <input name="password" type="password" placeholder="${c(ACCOUNT_LABEL_KEY.SERVERS_PASSWORD_PLACEHOLDER)}" />
        <button type="submit" class="primary" id="btn-password-submit">${c(ACCOUNT_LABEL_KEY.SERVERS_SIGN_IN_CTA)}</button>
      </form>
      <div class="btn-row">
        <button type="button" id="btn-qc-start">${c(ACCOUNT_LABEL_KEY.SERVERS_QC_START_CTA)}</button>
        <button type="button" class="primary" id="btn-qc-poll" hidden>${c(ACCOUNT_LABEL_KEY.SERVERS_QC_VERIFY_CTA)}</button>
        <button type="button" id="btn-demo-mode">${c(ACCOUNT_LABEL_KEY.SERVERS_DEMO_MODE_CTA)}</button>
      </div>
      <div data-slot="qc-panel" hidden>
        <div class="qc-code" aria-label="${c(ACCOUNT_LABEL_KEY.SERVERS_QC_CODE_ARIA)}" data-bind="qc-code"></div>
        <div class="muted">${c(ACCOUNT_LABEL_KEY.SERVERS_QC_HINT)}</div>
      </div>
    </div>
    <div class="status" data-slot="status-message" role="status" hidden></div>
  </section>`;
};

/** Renders the server rows HTML for in-place patching of `[data-slot="server-list"]`. */
export const renderServerRowsHtml = (
  servers: ReadonlyArray<SavedServerRecord>,
  activeId: string | null,
  probeBusy: boolean,
  t?: AccountCopyTranslator,
): string => {
  if (servers.length === 0) {
    return `<div class="muted">${escapeHtml(resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_EMPTY_LIST, t))}</div>`;
  }

  const disabledAttr = probeBusy ? ' disabled' : '';
  const connectText = escapeHtml(resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_CONNECT_CTA, t));
  const probingText = escapeHtml(resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_PROBING_CTA, t));
  const removeText = escapeHtml(resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_REMOVE_CTA, t));

  return servers
    .map(
      (s) => `<div class="row" data-server-id="${escapeHtml(s.id)}">
        <div><strong>${escapeHtml(s.name)}</strong>${s.id === activeId ? ' · Active' : ''}
          <div class="muted">${escapeHtml(s.url)}${s.version ? ` · v${escapeHtml(s.version)}` : ''}</div>
        </div>
        <div class="btn-row">
          <button type="button" class="primary" data-connect="${escapeHtml(s.id)}"${disabledAttr}>${probeBusy && s.id === activeId ? probingText : connectText}</button>
          <button type="button" class="danger" data-remove="${escapeHtml(s.id)}"${disabledAttr}>${removeText}</button>
        </div>
      </div>`,
    )
    .join('');
};
