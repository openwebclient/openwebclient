import { SETTINGS_SLOTS } from '@openwebclient/ui-tokens/constants';
import { PatchableElement } from '@openwebclient/ui-kit';
import {
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
  readElementChecked,
  readElementValue,
  readRecordString,
  writeElementChecked,
  writeElementValue,
} from '@openwebclient/ui-kit/dom-utils';

const SETTINGS_TABS = [
  { id: 'general', label: 'General & Appearance' },
  { id: 'servers', label: 'Servers & Gateway' },
  { id: 'subtitles', label: 'Captions & Subtitles' },
  { id: 'privacy', label: 'History & Privacy' },
  { id: 'legal', label: 'Legal & Diagnostics' },
] as const;

export type SettingsRouterTabId = (typeof SETTINGS_TABS)[number]['id'];

const toTabId = (val: string): SettingsRouterTabId =>
  SETTINGS_TABS.find((t) => t.id === val)?.id ?? 'general';

const ROUTER_STYLES = `[hidden]{display:none!important}.wrap{display:grid;gap:.85rem;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.tabs{display:flex;gap:.45rem;flex-wrap:wrap}.tabs button{padding:.45rem .8rem;border-radius:8px;border:1px solid var(--sbc-border);background:var(--sbc-surface);color:var(--sbc-text-secondary);cursor:pointer;font-weight:700}
.tabs button.active{background:var(--sbc-primary);border-color:transparent;color:var(--sbc-on-primary,#fff)}
.pane{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;display:grid;gap:.75rem}
.slot-card{display:grid;gap:.55rem}.slot-title{margin:0;font-size:.95rem;font-weight:700;color:var(--sbc-text)}.slot-desc{margin:0;font-size:.82rem;color:var(--sbc-text-secondary)}
.row{display:flex;gap:.6rem;flex-wrap:wrap}select,button.act{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:.4rem .65rem;cursor:pointer}
pre{margin:0;background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);padding:.7rem;border-radius:8px;color:var(--sbc-text-secondary);font-size:.78rem;overflow-x:auto}`;

const ensureChildNodesCompat = (root: ShadowRoot | null): void => {
  if (!root) return;
  const mockRoot: { innerHTML?: string } = root;
  if ('childNodes' in root) return;
  Object.defineProperty(root, 'childNodes', { get: () => (mockRoot.innerHTML ? [{}] : []), configurable: true });
};

const createRouterTemplate = (): string => {
  const tabsHtml = SETTINGS_TABS.map(
    (t) => `<button type="button" role="tab" aria-selected="false" data-tab="${t.id}">${escapeHtml(t.label)}</button>`,
  ).join('');

  return `<div class="wrap"><div class="tabs" role="tablist">${tabsHtml}</div>
    <div class="pane" role="tabpanel" data-pane="general">
      <label>App Language:<select data-setting="appLanguage"><option value="en-US">English (US)</option><option value="es-419">Español (LatAm)</option><option value="fr-FR">Français</option><option value="ja-JP">日本語</option><option value="ar-SA">العربية (RTL)</option></select></label>
      <div class="slot-card"><slot name="${SETTINGS_SLOTS.APPEARANCE}"></slot></div>
    </div>
    <div class="pane" role="tabpanel" data-pane="servers" hidden>
      <div class="slot-card"><h3 class="slot-title">Runtime Server &amp; LAN Gateway</h3><p class="slot-desc">Switch between built-in Open Catalog, local Jellyfin, or LAN gateway targets without reloading.</p><slot name="${SETTINGS_SLOTS.SERVERS}"></slot></div>
    </div>
    <div class="pane" role="tabpanel" data-pane="subtitles" hidden>
      <label><input type="checkbox" data-setting="closedCaptions" /> Enable Closed Captions</label>
      <label><input type="checkbox" data-setting="autoplayNext" checked /> Autoplay Next Episode</label>
      <div class="slot-card"><slot name="${SETTINGS_SLOTS.SUBTITLES}"></slot></div>
    </div>
    <div class="pane" role="tabpanel" data-pane="privacy" hidden>
      <div class="row"><button type="button" class="act" data-privacy="clear-watch-history">Clear Watch History</button><button type="button" class="act" data-privacy="clear-search-history">Clear Search History</button><button type="button" class="act" data-privacy="do-not-sell">Do Not Sell My Data Preferences</button></div>
    </div>
    <div class="pane" role="tabpanel" data-pane="legal" hidden>
      <div>MIT Open-Source Reference Client — Terms of Service &amp; Privacy Notice.</div><pre data-bind="device-info">{}</pre>
    </div>
  </div>`;
};

/** Tabbed settings router hosting slotted Appearance, Servers & Gateway, and Captions sections. */
export class SbcSettingsRouter extends PatchableElement {
  private _tab: SettingsRouterTabId = 'general';
  private _settings: Record<string, unknown> = {};
  private _deviceInfo: Record<string, unknown> = {};

  get activeTab(): SettingsRouterTabId { return this._tab; }
  set activeTab(val: string) {
    const next = toTabId(val);
    if (next === this._tab) return;
    this._tab = next;
    this.render();
  }

  set settings(val: Record<string, unknown> | null | undefined) { this._settings = val || {}; this.render(); }
  set deviceInfo(val: Record<string, unknown> | null | undefined) { this._deviceInfo = val || {}; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    ensureChildNodesCompat(ensureShadowRoot(this));
    const root = this.mountOnce(ROUTER_STYLES, createRouterTemplate(), (r) => this.bindEvents(r));
    if (!root) return;

    for (const t of SETTINGS_TABS) {
      const isActive = t.id === this._tab;
      this.patchAttr(`button[data-tab="${t.id}"]`, 'aria-selected', isActive ? 'true' : 'false');
      this.patchClass(`button[data-tab="${t.id}"]`, 'active', isActive);
      this.patchAttr(`[data-pane="${t.id}"]`, 'hidden', isActive ? null : '');
    }

    const s = this._settings || {};
    const langEl = root.querySelector('[data-setting="appLanguage"]');
    if (langEl && typeof s['appLanguage'] === 'string') writeElementValue(langEl, s['appLanguage']);

    writeElementChecked(root.querySelector('[data-setting="closedCaptions"]'), Boolean(s['closedCaptions']));
    writeElementChecked(root.querySelector('[data-setting="autoplayNext"]'), s['autoplayNext'] !== false);
    this.patchText('[data-bind="device-info"]', JSON.stringify(this._deviceInfo || {}, null, 2));
  }

  private bindEvents(root: ShadowRoot): void {
    root.querySelectorAll('button[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._tab = toTabId(btn.getAttribute('data-tab') || 'general');
        this.render();
        emitComponentEvent(this, 'sbc-settings-tab-change', { tab: this._tab });
      });
    });

    root.querySelectorAll('[data-setting]').forEach((el) => {
      el.addEventListener('change', () => {
        emitComponentEvent(this, 'sbc-setting-change', {
          key: el.getAttribute('data-setting'),
          value: readRecordString(el, 'type') === 'checkbox' ? readElementChecked(el) : readElementValue(el),
        });
      });
    });

    root.querySelectorAll('button[data-privacy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-privacy-action', { action: btn.getAttribute('data-privacy') });
      });
    });
  }
}

declare global { interface HTMLElementTagNameMap { 'sbc-settings-router': SbcSettingsRouter; } }
