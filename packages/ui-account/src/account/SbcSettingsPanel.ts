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
import { ACCOUNT_LABEL_KEY, resolveAccountCopy, type AccountLabelKey } from '../accountCopy.ts';
import { ensureChildNodesCompat } from './serverSwitcherPatch.ts';

const copy = (key: AccountLabelKey): string => escapeHtml(resolveAccountCopy(key));

const SETTINGS_PANEL_STYLES = `.panel{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border);border-radius:12px;padding:1.15rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.75rem;max-width:560px}
label{display:flex;justify-content:space-between;align-items:center;gap:1rem;font-size:.9rem}
select,button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:6px;padding:.35rem .6rem}
input[type="checkbox"]{accent-color:var(--sbc-primary,#e50914)}
pre{margin:0;background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);padding:.75rem;border-radius:8px;font-size:.76rem;color:var(--sbc-text-secondary);overflow-x:auto}`;

const createSettingsPanelTemplate = (): string => `<div class="panel">
  <label><span>${copy(ACCOUNT_LABEL_KEY.SETTINGS_CLOSED_CAPTIONS)}</span><input type="checkbox" data-key="closedCaptions" /></label>
  <label><span>${copy(ACCOUNT_LABEL_KEY.SETTINGS_AUTOPLAY_NEXT)}</span><input type="checkbox" data-key="autoplayNext" checked /></label>
  <label><span>${copy(ACCOUNT_LABEL_KEY.SETTINGS_AUDIO_LANGUAGE)}</span><select data-key="audioLanguage">
    <option value="en-US">${copy(ACCOUNT_LABEL_KEY.SETTINGS_LANG_EN_US)}</option>
    <option value="ja-JP">${copy(ACCOUNT_LABEL_KEY.SETTINGS_LANG_JA_JP)}</option>
    <option value="es-419">${copy(ACCOUNT_LABEL_KEY.SETTINGS_LANG_ES_419)}</option>
  </select></label>
  <pre data-bind="device-info">{}</pre>
</div>`;

export class SbcSettingsPanel extends PatchableElement {
  private _settings: Record<string, unknown> = {};
  private _deviceInfo: Record<string, unknown> = {};

  set settings(val: Record<string, unknown> | null | undefined) { this._settings = val || {}; this.render(); }
  set deviceInfo(val: Record<string, unknown> | null | undefined) { this._deviceInfo = val || {}; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    ensureChildNodesCompat(ensureShadowRoot(this));
    const root = this.mountOnce(SETTINGS_PANEL_STYLES, createSettingsPanelTemplate(), (mountedRoot) => {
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
