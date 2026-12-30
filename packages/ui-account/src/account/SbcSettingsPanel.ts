import { PatchableElement } from '@openwebclient/ui-kit';
import {
  emitComponentEvent,
  ensureShadowRoot,
  readElementChecked,
  readElementValue,
  readRecordString,
  writeElementChecked,
  writeElementValue,
} from '@openwebclient/ui-kit/dom-utils';

const SETTINGS_PANEL_STYLES = `.panel{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border);border-radius:12px;padding:1.15rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.75rem;max-width:560px}
label{display:flex;justify-content:space-between;align-items:center;gap:1rem;font-size:.9rem}
select,button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:6px;padding:.35rem .6rem}
input[type="checkbox"]{accent-color:var(--sbc-primary,#e50914)}
pre{margin:0;background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);padding:.75rem;border-radius:8px;font-size:.76rem;color:var(--sbc-text-secondary);overflow-x:auto}`;

const SETTINGS_PANEL_TEMPLATE = `<div class="panel">
  <label><span>Closed Captions</span><input type="checkbox" data-key="closedCaptions" /></label>
  <label><span>Autoplay Next Episode</span><input type="checkbox" data-key="autoplayNext" checked /></label>
  <label><span>Audio Language</span><select data-key="audioLanguage">
    <option value="en-US">English (US)</option>
    <option value="ja-JP">Japanese</option>
    <option value="es-419">Spanish</option>
  </select></label>
  <pre data-bind="device-info">{}</pre>
</div>`;

const ensureChildNodesCompat = (root: ShadowRoot | null): void => {
  if (!root) return;
  const mockRoot: { innerHTML?: string } = root;
  if ('childNodes' in root) return;
  Object.defineProperty(root, 'childNodes', { get: () => (mockRoot.innerHTML ? [{}] : []), configurable: true });
};

export class SbcSettingsPanel extends PatchableElement {
  private _settings: Record<string, unknown> = {};
  private _deviceInfo: Record<string, unknown> = {};

  set settings(val: Record<string, unknown> | null | undefined) { this._settings = val || {}; this.render(); }
  set deviceInfo(val: Record<string, unknown> | null | undefined) { this._deviceInfo = val || {}; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    ensureChildNodesCompat(ensureShadowRoot(this));
    const root = this.mountOnce(SETTINGS_PANEL_STYLES, SETTINGS_PANEL_TEMPLATE, (mountedRoot) => {
      mountedRoot.querySelectorAll('[data-key]').forEach((el) => {
        el.addEventListener('change', () => {
          const key = el.getAttribute('data-key');
          const value = readRecordString(el, 'type') === 'checkbox' ? readElementChecked(el) : readElementValue(el);
          emitComponentEvent(this, 'sbc-setting-change', { key, value });
        });
      });
    });
    if (!root) return;

    const s = this._settings || {};
    writeElementChecked(root.querySelector('[data-key="closedCaptions"]'), Boolean(s['closedCaptions']));
    writeElementChecked(root.querySelector('[data-key="autoplayNext"]'), s['autoplayNext'] !== false);

    const langEl = root.querySelector('[data-key="audioLanguage"]');
    if (langEl && typeof s['audioLanguage'] === 'string') writeElementValue(langEl, s['audioLanguage']);

    this.patchText('[data-bind="device-info"]', JSON.stringify(this._deviceInfo || {}, null, 2));
  }
}

declare global { interface HTMLElementTagNameMap { 'sbc-settings-panel': SbcSettingsPanel; } }
