import { renderQrSvg } from '@openwebclient/primitives/qr';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
  readElementChecked,
  readElementValue,
} from '@openwebclient/ui-kit/dom-utils';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy, type AccountLabelKey } from '../accountCopy.ts';

const copy = (key: AccountLabelKey): string => escapeHtml(resolveAccountCopy(key));

const HEADINGS: Readonly<Record<string, string>> = {
  email: resolveAccountCopy(ACCOUNT_LABEL_KEY.AUTH_SIGN_IN),
  register: resolveAccountCopy(ACCOUNT_LABEL_KEY.AUTH_CREATE_ACCOUNT),
  'forgot-password': resolveAccountCopy(ACCOUNT_LABEL_KEY.AUTH_RESET_PASSWORD),
  'quick-connect': resolveAccountCopy(ACCOUNT_LABEL_KEY.AUTH_QUICK_CONNECT),
};

export class SbcAuthGate extends BaseElement {
  private _statusMessage = '';

  static get observedAttributes(): string[] {
    return ['mode', 'device-code', 'activation-url'];
  }

  set statusMessage(msg: string | null | undefined) {
    this._statusMessage = msg ? String(msg) : '';
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  private renderBody(mode: string, code: string, activationBase: string): string {
    if (mode === 'email') {
      return `<form novalidate><input name="email" type="email" placeholder="${copy(ACCOUNT_LABEL_KEY.AUTH_EMAIL_PLACEHOLDER)}" aria-required="true" /><input name="password" type="password" placeholder="${copy(ACCOUNT_LABEL_KEY.SERVERS_PASSWORD_PLACEHOLDER)}" /><div class="row"><button type="submit">${copy(ACCOUNT_LABEL_KEY.AUTH_CONTINUE)}</button><button type="button" class="link" data-switch="register">${copy(ACCOUNT_LABEL_KEY.AUTH_CREATE_ACCOUNT)}</button><button type="button" class="link" data-switch="forgot-password">${copy(ACCOUNT_LABEL_KEY.AUTH_FORGOT_PASSWORD)}</button></div></form>`;
    }
    if (mode === 'register') {
      return `<form><input name="displayName" type="text" placeholder="${copy(ACCOUNT_LABEL_KEY.AUTH_DISPLAY_NAME_PLACEHOLDER)}" required /><input name="email" type="email" placeholder="${copy(ACCOUNT_LABEL_KEY.AUTH_EMAIL_PLACEHOLDER)}" required /><input name="password" type="password" placeholder="${copy(ACCOUNT_LABEL_KEY.AUTH_PASSWORD_MIN_PLACEHOLDER)}" required /><label class="tos"><input name="acceptTos" type="checkbox" required /> ${copy(ACCOUNT_LABEL_KEY.AUTH_ACCEPT_TOS)}</label><div class="row"><button type="submit">${copy(ACCOUNT_LABEL_KEY.AUTH_CREATE_ACCOUNT)}</button><button type="button" class="link" data-switch="email">${copy(ACCOUNT_LABEL_KEY.AUTH_BACK_TO_SIGN_IN)}</button></div></form>`;
    }
    if (mode === 'forgot-password') {
      return `<form><input name="email" type="email" placeholder="${copy(ACCOUNT_LABEL_KEY.AUTH_ACCOUNT_EMAIL_PLACEHOLDER)}" required /><div class="row"><button type="submit">${copy(ACCOUNT_LABEL_KEY.AUTH_SEND_RESET)}</button><button type="button" class="link" data-switch="email">${copy(ACCOUNT_LABEL_KEY.AUTH_BACK_TO_SIGN_IN)}</button></div></form>`;
    }

    const instructions = resolveAccountCopy(
      mode === 'quick-connect' ? ACCOUNT_LABEL_KEY.AUTH_QC_INSTRUCTIONS : ACCOUNT_LABEL_KEY.AUTH_PAIR_INSTRUCTIONS,
    );
    const pairCta = copy(
      mode === 'quick-connect' ? ACCOUNT_LABEL_KEY.AUTH_QC_CHECK_CTA : ACCOUNT_LABEL_KEY.AUTH_VERIFY_PAIRING_CTA,
    );
    return `<p>${escapeHtml(instructions)}</p>${mode === 'qr' || mode === 'quick-connect' ? `<div style="margin:0.5rem auto;width:fit-content;">${renderQrSvg(`${activationBase}?code=${code}`, { sizePx: 128 })}</div>` : ''}<div class="code">${escapeHtml(code)}</div><button type="button" data-action="pair">${pairCta}</button>`;
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const mode = this.getAttribute('mode') || 'email';
    const code = this.getAttribute('device-code') || 'ABCD-1234';
    const activationBase = this.getAttribute('activation-url') || 'https://activate.example.com/';
    const heading = HEADINGS[mode] || resolveAccountCopy(ACCOUNT_LABEL_KEY.AUTH_PAIR_DEVICE);

    root.innerHTML = `<style>.box{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong);border-radius:12px;padding:1.25rem;max-width:420px;color:var(--sbc-text);font-family:var(--sbc-font-sans)}h3{margin:0 0 .65rem}.code{font:700 1.4rem/1.2 var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;letter-spacing:.14em;background:var(--sbc-surface-deep);padding:.65rem;border-radius:8px;text-align:center;margin:.6rem 0 1rem;color:var(--sbc-highlight)}input[type="email"],input[type="password"],input[type="text"]{width:100%;padding:.55rem;margin-bottom:.65rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-deep);color:var(--sbc-text)}.tos{display:flex;gap:.45rem;align-items:center;font-size:.82rem;color:var(--sbc-text-secondary);margin-bottom:.75rem}.row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}button{padding:.55rem 1rem;border-radius:8px;border:none;background:var(--sbc-primary,#e50914);color:var(--sbc-on-primary,#fff);font-weight:700;cursor:pointer}button.link{background:transparent;color:var(--sbc-text-secondary);padding:.35rem .5rem;font-size:.84rem}.status{margin-bottom:.65rem;color:var(--sbc-highlight);font-size:.85rem}</style><div class="box"><h3>${escapeHtml(heading)}</h3>${this._statusMessage ? `<div class="status" role="status">${escapeHtml(this._statusMessage)}</div>` : ''}${this.renderBody(mode, code, activationBase)}</div>`;

    root.querySelector('form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = readElementValue(root.querySelector('input[name="email"]')).trim();
      if (mode === 'email' && !email) {
        this._statusMessage = resolveAccountCopy(ACCOUNT_LABEL_KEY.AUTH_EMAIL_REQUIRED);
        this.render();
        return;
      }

      const password = readElementValue(root.querySelector('input[name="password"]'));
      const displayName = readElementValue(root.querySelector('input[name="displayName"]'));
      const acceptTos = readElementChecked(root.querySelector('input[name="acceptTos"]'));
      emitComponentEvent(this, 'sbc-auth-submit', { mode, email, password, displayName, acceptTos });
    });

    root.querySelectorAll('button[data-switch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-switch');
        if (nextMode) this.setAttribute('mode', nextMode);
      });
    });

    root.querySelector('button[data-action="pair"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-auth-submit', { mode, code });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-auth-gate': SbcAuthGate;
  }
}
