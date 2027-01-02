import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, readElementValue } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy, type AccountLabelKey } from '../accountCopy.ts';
import {
  ACCOUNT_UI_EVENT,
  ADMIN_CONSOLE_TAB,
  ADMIN_CONSOLE_TABS,
  HW_ACCELERATION_MODE,
  HW_ACCELERATION_MODES,
  isAdminConsoleTab,
  type AdminConsoleTab,
  type HwAccelerationMode,
} from '../accountEnums.ts';

const copy = (key: AccountLabelKey): string => escapeHtml(resolveAccountCopy(key));

export type { AdminConsoleTab, HwAccelerationMode };

/** Aggregated server health, user, stream, transcoding, plugin, task, and log snapshot. */
export interface ServerAdminConsoleState {
  serverName?: string;
  version?: string;
  users?: ReadonlyArray<{ id: string; name: string; isAdmin?: boolean; disabled?: boolean }>;
  activeStreams?: ReadonlyArray<{ sessionId: string; userName: string; title: string; playMethod: string }>;
  hwAcceleration?: HwAccelerationMode;
  plugins?: ReadonlyArray<{ id: string; name: string; version: string; installed?: boolean }>;
  scheduledTasks?: ReadonlyArray<{ id: string; name: string; state: string }>;
  apiKeys?: ReadonlyArray<{ appName: string; tokenPreview: string }>;
  logs?: ReadonlyArray<string>;
}

export class SbcServerAdminConsole extends BaseElement {
  private _state: ServerAdminConsoleState = {};
  private _tab: AdminConsoleTab = ADMIN_CONSOLE_TAB.OVERVIEW;

  set adminState(val: ServerAdminConsoleState | null | undefined) {
    this._state = val ?? {};
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  private renderTabBody(st: ServerAdminConsoleState): string {
    if (this._tab === ADMIN_CONSOLE_TAB.USERS) {
      const list = (st.users ?? [])
        .map((u) => `<div class="row"><span>${escapeHtml(u.name)}${u.isAdmin ? copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_ADMIN_TAG) : ''}</span><button type="button" data-op="toggle-user" data-id="${escapeHtml(u.id)}">${copy(u.disabled ? ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_ENABLE : ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_DISABLE)}</button></div>`)
        .join('');
      return `${list || `<div class="muted">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_NO_USERS)}</div>`}<button type="button" data-op="create-user">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_ADD_USER)}</button>`;
    }

    if (this._tab === ADMIN_CONSOLE_TAB.STREAMS) {
      return (st.activeStreams ?? [])
        .map((s) => `<div class="row"><span>${escapeHtml(s.userName)} · ${escapeHtml(s.title)} (${escapeHtml(s.playMethod)})</span><button type="button" class="danger" data-op="stop-stream" data-id="${escapeHtml(s.sessionId)}">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_STOP)}</button></div>`)
        .join('') || `<div class="muted">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_NO_STREAMS)}</div>`;
    }

    if (this._tab === ADMIN_CONSOLE_TAB.TRANSCODING) {
      return `<label>${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_HW_ACCEL)} <select id="hw-accel">${HW_ACCELERATION_MODES.map((m) => `<option value="${m}" ${m === (st.hwAcceleration || HW_ACCELERATION_MODE.NONE) ? 'selected' : ''}>${m.toUpperCase()}</option>`).join('')}</select></label>`;
    }

    if (this._tab === ADMIN_CONSOLE_TAB.PLUGINS) {
      return (st.plugins ?? [])
        .map((p) => `<div class="row"><span>${escapeHtml(p.name)} v${escapeHtml(p.version)}</span><button type="button" data-op="${p.installed ? 'uninstall-plugin' : 'install-plugin'}" data-id="${escapeHtml(p.id)}">${copy(p.installed ? ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_UNINSTALL : ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_INSTALL)}</button></div>`)
        .join('') || `<div class="muted">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_NO_PLUGINS)}</div>`;
    }

    if (this._tab === ADMIN_CONSOLE_TAB.TASKS) {
      return (st.scheduledTasks ?? [])
        .map((t) => `<div class="row"><span>${escapeHtml(t.name)} (${escapeHtml(t.state)})</span><button type="button" data-op="run-task" data-id="${escapeHtml(t.id)}">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_RUN_NOW)}</button></div>`)
        .join('') || `<div class="muted">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_NO_TASKS)}</div>`;
    }

    if (this._tab === ADMIN_CONSOLE_TAB.APIKEYS) {
      const rows = (st.apiKeys ?? []).map((k) => `<div class="row"><span>${escapeHtml(k.appName)} · <code>${escapeHtml(k.tokenPreview)}</code></span><button type="button" class="danger" data-op="revoke-key" data-id="${escapeHtml(k.appName)}">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_REVOKE)}</button></div>`).join('');
      return `${rows || `<div class="muted">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_NO_KEYS)}</div>`}<button type="button" data-op="create-key">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_CREATE_KEY)}</button>`;
    }

    if (this._tab === ADMIN_CONSOLE_TAB.LOGS) {
      return `<pre class="logs">${escapeHtml((st.logs ?? [resolveAccountCopy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_NO_LOGS)]).join('\n'))}</pre>`;
    }

    return `<div><strong>${escapeHtml(st.serverName || resolveAccountCopy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_DEFAULT_SERVER))}</strong> · Version <code>${escapeHtml(st.version || '10.10.0')}</code></div>
      <div class="row"><button type="button" data-op="refresh-library">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_SCAN_LIBRARIES)}</button><button type="button" data-op="restart-server">${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_RESTART_SERVER)}</button></div>`;
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const t = SBC_DESIGN_TOKENS;
    root.innerHTML = `<style>.console{background:${t.surface};border:1px solid ${t.border};border-radius:${t.radiusMd};padding:1rem;color:${t.text};font-family:${t.fontSans};display:grid;gap:.75rem}.tabs,.row{display:flex;gap:.45rem;flex-wrap:wrap;align-items:center;justify-content:space-between}.tabs{justify-content:flex-start}.muted{color:${t.textMuted};font-size:.82rem}.logs{background:${t.surfaceDeep};padding:.75rem;border-radius:${t.radiusSm};font-family:${t.fontMono};font-size:.74rem;max-height:200px;overflow:auto;margin:0}button{padding:.38rem .72rem;border-radius:${t.radiusSm};border:1px solid ${t.borderStrong};background:${t.surfaceAlt};color:${t.text};cursor:pointer;font-weight:600;font-size:.8rem}button.active{background:${t.primary};border-color:${t.accent}}button.danger{background:${t.danger};border-color:${t.danger}}</style><section class="console" aria-label="${copy(ACCOUNT_LABEL_KEY.ADMIN_CONSOLE_ARIA)}"><div class="tabs">${ADMIN_CONSOLE_TABS.map((tab) => `<button type="button" class="${tab === this._tab ? 'active' : ''}" data-tab="${tab}">${tab.toUpperCase()}</button>`).join('')}</div><div style="display:grid;gap:.5rem">${this.renderTabBody(this._state)}</div></section>`;

    root.querySelectorAll('button[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        const raw = b.getAttribute('data-tab');
        this._tab = isAdminConsoleTab(raw) ? raw : ADMIN_CONSOLE_TAB.OVERVIEW;
        this.render();
      }),
    );
    root.querySelectorAll('button[data-op]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, ACCOUNT_UI_EVENT.ADMIN_CONSOLE_ACTION, {
          action: b.getAttribute('data-op'),
          id: b.getAttribute('data-id') || undefined,
          tab: this._tab,
        });
      }),
    );
    root.querySelector('#hw-accel')?.addEventListener('change', (e) => {
      const value = readElementValue(e.target, HW_ACCELERATION_MODE.NONE) || HW_ACCELERATION_MODE.NONE;
      emitComponentEvent(this, ACCOUNT_UI_EVENT.ADMIN_CONSOLE_ACTION, { action: 'set-hw-accel', value, tab: ADMIN_CONSOLE_TAB.TRANSCODING });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-server-admin-console': SbcServerAdminConsole;
  }
}
