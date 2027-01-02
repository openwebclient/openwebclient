import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, readElementChecked, readElementValue, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy, type AccountLabelKey } from '../accountCopy.ts';

const copy = (key: AccountLabelKey): string => escapeHtml(resolveAccountCopy(key));
const WIZARD_STEPS = ['language', 'admin-account', 'libraries', 'remote-access', 'complete'] as const;

export class SbcSetupWizard extends BaseElement {
  private _stepIndex = 0;
  private _values: Record<string, string | boolean> = {
    locale: 'en-US',
    adminUsername: 'admin',
    libraryName: 'Movies & Series',
    allowRemote: true,
  };

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const step = WIZARD_STEPS[this._stepIndex] ?? 'language';
    const isLast = this._stepIndex >= WIZARD_STEPS.length - 1;

    let fields = '';
    if (step === 'language') {
      fields = `<label>${copy(ACCOUNT_LABEL_KEY.WIZARD_DISPLAY_LANG)} <select name="locale"><option value="en-US">${copy(ACCOUNT_LABEL_KEY.SETTINGS_LANG_EN_US)}</option><option value="es-419">Español</option><option value="ja-JP">日本語</option><option value="ar-SA">العربية (RTL)</option></select></label>`;
    } else if (step === 'admin-account') {
      fields = `<input name="adminUsername" value="${escapeHtml(this._values['adminUsername'])}" placeholder="${copy(ACCOUNT_LABEL_KEY.WIZARD_ADMIN_USER_PLACEHOLDER)}" /><input name="adminPassword" type="password" placeholder="${copy(ACCOUNT_LABEL_KEY.WIZARD_ADMIN_PASS_PLACEHOLDER)}" />`;
    } else if (step === 'libraries') {
      fields = `<input name="libraryName" value="${escapeHtml(this._values['libraryName'])}" placeholder="${copy(ACCOUNT_LABEL_KEY.WIZARD_LIBRARY_PLACEHOLDER)}" />`;
    } else if (step === 'remote-access') {
      fields = `<label><input name="allowRemote" type="checkbox" ${this._values['allowRemote'] ? 'checked' : ''} /> ${copy(ACCOUNT_LABEL_KEY.WIZARD_REMOTE_LABEL)}</label>`;
    } else {
      fields = `<p>${copy(ACCOUNT_LABEL_KEY.WIZARD_READY_PREFIX)}<strong>${escapeHtml(this._values['adminUsername'])}</strong> · ${copy(ACCOUNT_LABEL_KEY.WIZARD_READY_LIBRARY_LABEL)} <strong>${escapeHtml(this._values['libraryName'])}</strong></p>`;
    }

    const t = SBC_DESIGN_TOKENS;
    root.innerHTML = `<style>.wizard{background:${t.surface};border:1px solid ${t.border};border-radius:${t.radiusMd};padding:1.25rem;max-width:480px;color:${t.text};font-family:${t.fontSans};display:grid;gap:.75rem}.meta{color:${t.accent};font-size:.78rem;font-weight:700;text-transform:uppercase}input[type="text"],input[type="password"],input:not([type]),select{width:100%;box-sizing:border-box;padding:.5rem;margin:.25rem 0;border-radius:${t.radiusSm};border:1px solid ${t.borderStrong};background:${t.surfaceAlt};color:${t.text}}.actions{display:flex;gap:.55rem}button{padding:.45rem .9rem;border-radius:${t.radiusSm};border:none;background:${t.primary};color:${t.onPrimary};font-weight:600;cursor:pointer}button.sec{background:${t.surfaceAlt};border:1px solid ${t.borderStrong}}</style>` +
      `<section class="wizard" aria-label="${copy(ACCOUNT_LABEL_KEY.WIZARD_ARIA)}">` +
        `<div class="meta">${copy(ACCOUNT_LABEL_KEY.WIZARD_STEP_PREFIX)} ${this._stepIndex + 1} / ${WIZARD_STEPS.length} · ${escapeHtml(step)}</div>` +
        `<div class="fields">${fields}</div>` +
        `<div class="actions">${this._stepIndex > 0 ? `<button type="button" class="sec" data-dir="back">${copy(ACCOUNT_LABEL_KEY.WIZARD_BACK)}</button>` : ''}<button type="button" data-dir="${isLast ? 'finish' : 'next'}">${copy(isLast ? ACCOUNT_LABEL_KEY.WIZARD_FINISH : ACCOUNT_LABEL_KEY.WIZARD_NEXT)}</button></div>` +
      `</section>`;

    const captureInputs = (): void => {
      root.querySelectorAll('input, select').forEach((el) => {
        const name = readRecordString(el, 'name') || el.getAttribute('name') || '';
        if (!name) return;
        this._values[name] = readRecordString(el, 'type') === 'checkbox' ? readElementChecked(el) : readElementValue(el);
      });
    };

    root.querySelector('button[data-dir="back"]')?.addEventListener('click', () => {
      captureInputs();
      this._stepIndex = Math.max(0, this._stepIndex - 1);
      this.render();
    });
    root.querySelector('button[data-dir="next"]')?.addEventListener('click', () => {
      captureInputs();
      this._stepIndex = Math.min(WIZARD_STEPS.length - 1, this._stepIndex + 1);
      this.render();
    });
    root.querySelector('button[data-dir="finish"]')?.addEventListener('click', () => {
      captureInputs();
      emitComponentEvent(this, 'sbc-wizard-complete', { ...this._values });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-setup-wizard': SbcSetupWizard;
  }
}
