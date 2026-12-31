import type { UserSafeError } from '@openwebclient/data-types/error';
import { PatchableElement } from '@openwebclient/ui-kit';
import { emitComponentEvent, ensureShadowRoot, readElementValue } from '@openwebclient/ui-kit/dom-utils';
import { createServerSwitcherTemplate, renderServerRowsHtml, stripGatewayLabel } from './serverSwitcherDom.ts';
import {
  ensureChildNodesCompat,
  findClosestAttr,
  patchAuthSectionNodes,
  patchErrorBannerNodes,
  patchStepHeaderNodes,
  type SwitcherPatchOps,
} from './serverSwitcherPatch.ts';
import { SERVER_SWITCHER_STYLES } from './serverSwitcherStyles.ts';
import { SERVER_AUTH_MODE, SERVER_SWITCHER_ACTION, SERVER_SWITCHER_EVENT } from './serverSwitcherEvents.ts';
import type { InlineErrorBannerState, QuickConnectUiState, SavedServerRecord, ServerConnectionStepState } from './types.ts';

export type {
  ConnectionStepPhase,
  InlineErrorBannerState,
  QuickConnectUiState,
  SavedServerRecord,
  ServerConnectionStepState,
} from './types.ts';

export class SbcServerSwitcher extends PatchableElement {
  private _servers: ReadonlyArray<SavedServerRecord> = [];
  private _activeId: string | null = null;
  private _quickConnect: QuickConnectUiState | null = null;
  private _statusMessage = '';
  private _authBusy = false;
  private _probeBusy = false;
  private _connectionState: ServerConnectionStepState | null = null;
  private _errorBanner: InlineErrorBannerState | UserSafeError | null = null;
  private _lastServerListHtml = '';

  set servers(list: ReadonlyArray<SavedServerRecord> | null | undefined) { this._servers = Array.isArray(list) ? list : []; this.render(); }
  set activeServerId(id: string | null | undefined) { this._activeId = id ?? null; this.render(); }
  set quickConnectState(state: QuickConnectUiState | null | undefined) { this._quickConnect = state ?? null; this.render(); }
  set statusMessage(msg: string | null | undefined) { this._statusMessage = msg ?? ''; this.render(); }
  set authBusy(busy: boolean | null | undefined) { this._authBusy = Boolean(busy); this.render(); }
  set probeBusy(busy: boolean | null | undefined) { this._probeBusy = Boolean(busy); this.render(); }
  set connectionState(state: ServerConnectionStepState | null | undefined) { this._connectionState = state ?? null; this.render(); }
  set errorBanner(banner: InlineErrorBannerState | UserSafeError | null | undefined) { this._errorBanner = banner ?? null; this.render(); }

  connectedCallback(): void { this.render(); }

  private getActiveServer(): SavedServerRecord | null {
    return this._servers.find((s) => s.id === this._activeId) ?? this._servers[0] ?? null;
  }

  private getActiveTargetUrl(): string {
    const active = this.getActiveServer();
    return stripGatewayLabel(active?.targetUrl ?? active?.url ?? '');
  }

  private resolveStepState(activeServer: SavedServerRecord | null): ServerConnectionStepState {
    if (this._connectionState) return this._connectionState;

    const serverName = activeServer?.name ?? null;
    const serverUrl = activeServer?.targetUrl ?? activeServer?.url ?? null;
    if (this._probeBusy) return { phase: 'probing', serverName, serverUrl };
    if (this._authBusy) return { phase: 'authenticating', serverName, serverUrl };
    return activeServer ? { phase: 'connected', serverName, serverUrl } : { phase: 'disconnected' };
  }

  private get patchOps(): SwitcherPatchOps {
    return { patchText: (sel, text) => this.patchText(sel, text), patchAttr: (sel, name, val) => this.patchAttr(sel, name, val) };
  }

  render(): void {
    ensureChildNodesCompat(ensureShadowRoot(this));
    const root = this.mountOnce(SERVER_SWITCHER_STYLES, createServerSwitcherTemplate(), (r) => this.bindEvents(r));
    if (!root) return;
    const activeServer = this.getActiveServer();
    const stepState = this.resolveStepState(activeServer);

    patchStepHeaderNodes(this.patchOps, stepState);
    patchErrorBannerNodes(this.patchOps, this._errorBanner);
    this.patchServerList();
    patchAuthSectionNodes(this.patchOps, {
      phase: stepState.phase, serverName: activeServer?.name ?? null, authBusy: this._authBusy,
      quickConnectCode: this._quickConnect?.code ?? null, statusMessage: this._statusMessage,
    });
  }

  private patchServerList(): void {
    this.patchText('[data-bind="servers-heading"]', `Connected Jellyfin Servers (${this._servers.length})`);
    const nextHtml = renderServerRowsHtml(this._servers, this._activeId, this._probeBusy);
    if (nextHtml !== this._lastServerListHtml) {
      const listEl = this.shadowRoot?.querySelector('[data-slot="server-list"]');
      if (listEl) listEl.innerHTML = nextHtml;
      this._lastServerListHtml = nextHtml;
    }

    this.patchText('#btn-add-server', this._probeBusy ? 'Probing…' : 'Add & Ping Server');
    this.patchAttr('#btn-add-server', 'disabled', this._probeBusy ? '' : null);
  }

  private bindEvents(root: ShadowRoot): void {
    root.querySelector('[data-slot="server-list"]')?.addEventListener('click', (e: Event) => {
      const connectId = findClosestAttr(e.target, 'data-connect');
      if (connectId) { if (!this._probeBusy) emitComponentEvent(this, SERVER_SWITCHER_EVENT.ACTION, { action: SERVER_SWITCHER_ACTION.CONNECT, serverId: connectId }); return; }
      const removeId = findClosestAttr(e.target, 'data-remove');
      if (removeId && !this._probeBusy) emitComponentEvent(this, SERVER_SWITCHER_EVENT.ACTION, { action: SERVER_SWITCHER_ACTION.REMOVE, serverId: removeId });
    });

    root.querySelector('#add-server-form')?.addEventListener('submit', (e: Event) => {
      e.preventDefault();
      if (this._probeBusy) return;
      const url = readElementValue(root.querySelector('input[name="serverUrl"]')).trim();
      if (url) emitComponentEvent(this, SERVER_SWITCHER_EVENT.ACTION, { action: SERVER_SWITCHER_ACTION.ADD, url });
    });

    root.querySelector('input[name="username"]')?.addEventListener('input', () => this.patchAttr('input[name="username"]', 'aria-invalid', null));

    root.querySelector('#password-auth-form')?.addEventListener('submit', (e: Event) => {
      e.preventDefault();
      if (this._authBusy) return;
      const username = readElementValue(root.querySelector('input[name="username"]')).trim();
      const password = readElementValue(root.querySelector('input[name="password"]'));
      if (!username) {
        this.patchAttr('input[name="username"]', 'aria-invalid', 'true');
        this.patchText('[data-slot="status-message"]', 'Username is required to sign in.');
        this.patchAttr('[data-slot="status-message"]', 'hidden', null);
        return;
      }

      this.patchAttr('input[name="username"]', 'aria-invalid', null);
      emitComponentEvent(this, SERVER_SWITCHER_EVENT.AUTH, { mode: SERVER_AUTH_MODE.PASSWORD, serverUrl: this.getActiveTargetUrl(), username, password });
    });

    root.querySelector('#btn-qc-start')?.addEventListener('click', () => { if (!this._authBusy) emitComponentEvent(this, SERVER_SWITCHER_EVENT.AUTH, { mode: SERVER_AUTH_MODE.QUICK_CONNECT_START, serverUrl: this.getActiveTargetUrl() }); });
    root.querySelector('#btn-qc-poll')?.addEventListener('click', () => { if (this._quickConnect && !this._authBusy) emitComponentEvent(this, SERVER_SWITCHER_EVENT.AUTH, { mode: SERVER_AUTH_MODE.QUICK_CONNECT_POLL, serverUrl: this.getActiveTargetUrl(), secret: this._quickConnect.secret }); });

    root.querySelector('#btn-demo-mode')?.addEventListener('click', () => emitComponentEvent(this, SERVER_SWITCHER_EVENT.ACTION, { action: SERVER_SWITCHER_ACTION.DEMO_MODE }));
    root.querySelector('#btn-err-retry')?.addEventListener('click', () => emitComponentEvent(this, SERVER_SWITCHER_EVENT.ERROR_RETRY, { serverUrl: this.getActiveTargetUrl() }));
    root.querySelector('#btn-err-dismiss')?.addEventListener('click', () => { this._errorBanner = null; patchErrorBannerNodes(this.patchOps, null); emitComponentEvent(this, SERVER_SWITCHER_EVENT.ERROR_DISMISS, {}); });
  }
}

declare global { interface HTMLElementTagNameMap { 'sbc-server-switcher': SbcServerSwitcher; } }
