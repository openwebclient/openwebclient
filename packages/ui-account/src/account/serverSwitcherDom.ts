import { escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import type { ConnectionStepPhase, SavedServerRecord } from './types.ts';

/** Canonical ordered phases of the stepped server connection & auth flow. */
export const CONNECTION_STEPS: ReadonlyArray<{ readonly id: ConnectionStepPhase; readonly label: string }> = [
  { id: 'disconnected', label: 'Disconnected' },
  { id: 'probing', label: 'Probing' },
  { id: 'connected', label: 'Connected' },
  { id: 'authenticating', label: 'Authenticating' },
  { id: 'authenticated', label: 'Signed In' },
];

export const stripGatewayLabel = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  const viaIndex = trimmed.indexOf(' via ');
  return viaIndex >= 0 ? trimmed.slice(0, viaIndex).trim() : trimmed;
};

/** Static Shadow DOM shell mounted strictly once by `SbcServerSwitcher`. */
export const createServerSwitcherTemplate = (): string => {
  const stepPills = CONNECTION_STEPS.map(
    (step) =>
      `<span class="step-pill" data-step-pill="${step.id}" data-step-state="idle">${escapeHtml(step.label)}</span>`,
  ).join('');

  return `<section class="box" aria-label="${escapeHtml(tComponent('servers.title', 'Connect Jellyfin Media Server'))}">
    <div class="step-header" aria-label="Connection State">
      <div class="step-bar" role="status" aria-live="polite">${stepPills}</div>
      <div class="status-row">
        <span class="badge" data-bind="server-reachability">Server: Disconnected</span>
        <span class="badge" data-bind="user-session">Session: Signed Out</span>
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
        <button type="button" id="btn-err-retry">Retry</button>
        <button type="button" id="btn-err-dismiss">Dismiss</button>
      </div>
    </div>
    <div class="section">
      <h3 data-bind="servers-heading">Connected Jellyfin Servers (0)</h3>
      <div data-slot="server-list"></div>
      <form id="add-server-form">
        <input name="serverUrl" type="url" placeholder="https://jellyfin.myhome.arpa:8096" required />
        <button type="submit" class="primary" id="btn-add-server">Add &amp; Ping Server</button>
      </form>
    </div>
    <div class="section muted" data-slot="auth-gate-hint">
      Connect to a Jellyfin server above before signing in.
    </div>
    <div class="section" data-slot="auth-section" hidden>
      <h3 data-bind="auth-heading">Sign In to Jellyfin Server</h3>
      <form id="password-auth-form" novalidate>
        <input name="username" type="text" placeholder="Username" aria-required="true" />
        <input name="password" type="password" placeholder="Password (optional)" />
        <button type="submit" class="primary" id="btn-password-submit">Sign In</button>
      </form>
      <div class="btn-row">
        <button type="button" id="btn-qc-start">Start QuickConnect (6-Digit Code)</button>
        <button type="button" class="primary" id="btn-qc-poll" hidden>Verify QuickConnect</button>
        <button type="button" id="btn-demo-mode">Use Built-In Open Catalog</button>
      </div>
      <div data-slot="qc-panel" hidden>
        <div class="qc-code" aria-label="QuickConnect Code" data-bind="qc-code"></div>
        <div class="muted">Approve this code in Jellyfin Dashboard → Quick Connect, then click Verify QuickConnect.</div>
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
): string => {
  if (servers.length === 0) {
    return '<div class="muted">No saved Jellyfin servers yet. Add your personal anime server URL below.</div>';
  }

  const disabledAttr = probeBusy ? ' disabled' : '';
  return servers
    .map(
      (s) => `<div class="row" data-server-id="${escapeHtml(s.id)}">
        <div><strong>${escapeHtml(s.name)}</strong>${s.id === activeId ? ' · Active' : ''}
          <div class="muted">${escapeHtml(s.url)}${s.version ? ` · v${escapeHtml(s.version)}` : ''}</div>
        </div>
        <div class="btn-row">
          <button type="button" class="primary" data-connect="${escapeHtml(s.id)}"${disabledAttr}>${probeBusy && s.id === activeId ? 'Probing…' : 'Connect'}</button>
          <button type="button" class="danger" data-remove="${escapeHtml(s.id)}"${disabledAttr}>Remove</button>
        </div>
      </div>`,
    )
    .join('');
};
