import { escapeHtml, readElementValue, tComponent, writeElementValue } from '@openwebclient/ui-kit/dom-utils';
import type { QuickConnectUiState, SavedServerRecord } from './SbcServerSwitcher.ts';
import { SERVER_SWITCHER_STYLES } from './serverSwitcherStyles.ts';

const INPUT_NAMES = ['serverUrl', 'username', 'password'] as const;

/** Preserved live input values and active focus captured across `SbcServerSwitcher` re-renders. */
export interface PreservedSwitcherInputs {
  serverUrl: string;
  username: string;
  password: string;
  focusedName: string | null;
}

export const stripGatewayLabel = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  const viaIndex = trimmed.indexOf(' via ');
  return viaIndex >= 0 ? trimmed.slice(0, viaIndex).trim() : trimmed;
};

export const captureSwitcherInputs = (root: ShadowRoot): PreservedSwitcherInputs => {
  const focusedName = root.activeElement?.getAttribute('name') ?? null;

  return {
    serverUrl: readElementValue(root.querySelector('input[name="serverUrl"]')),
    username: readElementValue(root.querySelector('input[name="username"]')),
    password: readElementValue(root.querySelector('input[name="password"]')),
    focusedName: focusedName && INPUT_NAMES.some((n) => n === focusedName) ? focusedName : null,
  };
};

export const restoreSwitcherInputs = (root: ShadowRoot, preserved: PreservedSwitcherInputs): void => {
  const values: Record<(typeof INPUT_NAMES)[number], string> = {
    serverUrl: preserved.serverUrl,
    username: preserved.username,
    password: preserved.password,
  };

  for (const name of INPUT_NAMES) {
    const input = root.querySelector(`input[name="${name}"]`);
    if (input && values[name]) writeElementValue(input, values[name]);
  }

  if (preserved.focusedName) {
    const focused = root.querySelector(`input[name="${preserved.focusedName}"]`);
    if (focused instanceof HTMLElement) focused.focus();
  }
};

export const renderServerSwitcherHtml = (opts: {
  servers: ReadonlyArray<SavedServerRecord>;
  activeId: string | null;
  activeServer: SavedServerRecord | null;
  quickConnect: QuickConnectUiState | null;
  statusMessage: string;
  authBusy: boolean;
}): string => {
  const disabledAttr = opts.authBusy ? ' disabled' : '';
  const serverRows = opts.servers
    .map(
      (s) => `<div class="row">
        <div>
          <strong>${escapeHtml(s.name)}</strong>${s.id === opts.activeId ? ' · Active' : ''}
          <div class="muted">${escapeHtml(s.url)}${s.version ? ` · v${escapeHtml(s.version)}` : ''}</div>
        </div>
        <div class="btn-row">
          <button type="button" class="primary" data-connect="${escapeHtml(s.id)}">Connect</button>
          <button type="button" class="danger" data-remove="${escapeHtml(s.id)}">Remove</button>
        </div>
      </div>`,
    )
    .join('');

  return `
    <style>${SERVER_SWITCHER_STYLES}</style>
    <section class="box" aria-label="${escapeHtml(tComponent('servers.title', 'Connect Jellyfin Media Server'))}">
      <div class="section">
        <h3>Connected Jellyfin Servers (${opts.servers.length})</h3>
        ${serverRows || '<div class="muted">No saved Jellyfin servers yet. Add your personal anime server URL below.</div>'}
        <form id="add-server-form">
          <input name="serverUrl" type="url" placeholder="https://jellyfin.myhome.arpa:8096" required />
          <button type="submit" class="primary">Add &amp; Ping Server</button>
        </form>
      </div>
      <div class="section">
        <h3>Sign In to ${escapeHtml(opts.activeServer?.name ?? 'Jellyfin Server')}</h3>
        <form id="password-auth-form">
          <input name="username" type="text" placeholder="Username" required />
          <input name="password" type="password" placeholder="Password (optional)" />
          <button type="submit" class="primary"${disabledAttr}>${opts.authBusy ? 'Signing In…' : 'Sign In'}</button>
        </form>
        <div class="btn-row">
          <button type="button" id="btn-qc-start"${disabledAttr}>Start QuickConnect (6-Digit Code)</button>
          ${opts.quickConnect ? `<button type="button" class="primary" id="btn-qc-poll"${disabledAttr}>Verify QuickConnect</button>` : ''}
          <button type="button" id="btn-demo-mode">Use Built-In Open Catalog</button>
        </div>
        ${opts.quickConnect ? `<div class="qc-code" aria-label="QuickConnect Code">${escapeHtml(opts.quickConnect.code)}</div><div class="muted">Approve this code in Jellyfin Dashboard → Quick Connect, then click Verify QuickConnect.</div>` : ''}
      </div>
      ${opts.statusMessage ? `<div class="status">${escapeHtml(opts.statusMessage)}</div>` : ''}
    </section>
  `;
};
