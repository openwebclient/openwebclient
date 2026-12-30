import { BaseElement, emitComponentEvent, ensureShadowRoot, readElementValue } from '@openwebclient/ui-kit/dom-utils';
import {
  captureSwitcherInputs,
  renderServerSwitcherHtml,
  restoreSwitcherInputs,
  stripGatewayLabel,
} from './serverSwitcherDom.ts';

/** Persisted media server connection record displayed by `SbcServerSwitcher`. */
export interface SavedServerRecord {
  id: string;
  name: string;
  url: string;
  targetUrl?: string;
  flavor?: 'jellyfin' | 'ott';
  version?: string;
}

/** Active QuickConnect 6-digit pairing session displayed inside `SbcServerSwitcher`. */
export interface QuickConnectUiState {
  code: string;
  secret: string;
  authenticated?: boolean;
}

export class SbcServerSwitcher extends BaseElement {
  private _servers: ReadonlyArray<SavedServerRecord> = [];
  private _activeId: string | null = null;
  private _quickConnect: QuickConnectUiState | null = null;
  private _statusMessage = '';
  private _authBusy = false;

  set servers(list: ReadonlyArray<SavedServerRecord> | null | undefined) {
    this._servers = Array.isArray(list) ? list : [];
    this.render();
  }

  set activeServerId(id: string | null | undefined) {
    this._activeId = id ?? null;
    this.render();
  }

  set quickConnectState(state: QuickConnectUiState | null | undefined) {
    this._quickConnect = state ?? null;
    this.render();
  }

  set statusMessage(msg: string | null | undefined) {
    this._statusMessage = msg ?? '';
    this.render();
  }

  set authBusy(busy: boolean | null | undefined) {
    this._authBusy = Boolean(busy);
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const preserved = captureSwitcherInputs(root);
    const activeServer = this._servers.find((s) => s.id === this._activeId) ?? this._servers[0] ?? null;
    const targetUrl = stripGatewayLabel(activeServer?.targetUrl ?? activeServer?.url ?? '');

    root.innerHTML = renderServerSwitcherHtml({
      servers: this._servers,
      activeId: this._activeId,
      activeServer,
      quickConnect: this._quickConnect,
      statusMessage: this._statusMessage,
      authBusy: this._authBusy,
    });

    restoreSwitcherInputs(root, preserved);
    this.bindEvents(root, targetUrl);
  }

  private bindEvents(root: ShadowRoot, activeUrl: string): void {
    root.querySelectorAll('button[data-connect]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-server-action', { action: 'connect', serverId: b.getAttribute('data-connect') });
      }),
    );

    root.querySelectorAll('button[data-remove]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-server-action', { action: 'remove', serverId: b.getAttribute('data-remove') });
      }),
    );

    root.querySelector('#add-server-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const url = readElementValue(root.querySelector('input[name="serverUrl"]')).trim();
      if (url) emitComponentEvent(this, 'sbc-server-action', { action: 'add', url });
    });

    root.querySelector('#password-auth-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this._authBusy) return;
      const username = readElementValue(root.querySelector('input[name="username"]')).trim();
      const password = readElementValue(root.querySelector('input[name="password"]'));
      if (username) {
        emitComponentEvent(this, 'sbc-server-auth', { mode: 'password', serverUrl: activeUrl, username, password });
      }
    });

    root.querySelector('#btn-qc-start')?.addEventListener('click', () => {
      if (!this._authBusy) emitComponentEvent(this, 'sbc-server-auth', { mode: 'quick-connect-start', serverUrl: activeUrl });
    });

    root.querySelector('#btn-qc-poll')?.addEventListener('click', () => {
      if (this._quickConnect && !this._authBusy) {
        emitComponentEvent(this, 'sbc-server-auth', {
          mode: 'quick-connect-poll',
          serverUrl: activeUrl,
          secret: this._quickConnect.secret,
        });
      }
    });

    root.querySelector('#btn-demo-mode')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-server-action', { action: 'demo-mode' });
    });
  }
}

declare global { interface HTMLElementTagNameMap { 'sbc-server-switcher': SbcServerSwitcher; } }
