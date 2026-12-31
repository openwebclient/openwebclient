import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, readElementValue, tComponent } from '@openwebclient/ui-kit/dom-utils';
import {
  ACCOUNT_MIGRATION_MODE,
  ACCOUNT_UI_EVENT,
  isAccountMigrationMode,
  type AccountMigrationMode,
} from '../accountEnums.ts';

export type { AccountMigrationMode };

const MIGRATION_CSS = `:host{display:block;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.card{max-width:460px;background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:14px;padding:18px;display:grid;gap:12px}
.tabs{display:flex;gap:6px;flex-wrap:wrap}
button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:8px 12px;cursor:pointer;font-weight:700;font-size:12px}
button:hover{background:var(--sbc-surface-elevated)}
button.active,button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
input{width:100%;background:var(--sbc-surface-deep);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:9px 10px}
.sso-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
.muted{color:var(--sbc-text-muted);font-size:12px}
`;

/**
 * Legacy account migration (`UserMigrationView`), guest soft-registration
 * upgrade (`route-soft-registration`), and federated SSO handoff component.
 */
export class SbcAccountMigration extends BaseElement {
  #mode: AccountMigrationMode = ACCOUNT_MIGRATION_MODE.MIGRATE;
  #legacyBrand = 'Legacy Account';
  #statusMessage = '';

  set mode(value: AccountMigrationMode) { this.#mode = value; this.render(); }
  get mode(): AccountMigrationMode { return this.#mode; }

  set legacyBrand(value: string) { this.#legacyBrand = String(value || 'Legacy Account'); this.render(); }
  get legacyBrand(): string { return this.#legacyBrand; }

  set statusMessage(value: string) { this.#statusMessage = String(value || ''); this.render(); }
  get statusMessage(): string { return this.#statusMessage; }

  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const mode = this.#mode;
    const body = mode === ACCOUNT_MIGRATION_MODE.MIGRATE
      ? `<p class="muted">${escapeHtml(tComponent('migration.desc', `Merge your ${this.#legacyBrand} watchlist and watch history into OpenClient.`))}</p>
         <input id="mig-email" type="email" placeholder="Legacy account email" />
         <input id="mig-pass" type="password" placeholder="Legacy account password" />
         <button id="btn-migrate" class="primary" type="button">Merge Account & History</button>`
      : mode === ACCOUNT_MIGRATION_MODE.SOFT_REGISTER
        ? `<p class="muted">Save your guest watch progress by attaching an email and password.</p>
           <input id="soft-email" type="email" placeholder="Email address" />
           <input id="soft-pass" type="password" placeholder="Create password" />
           <button id="btn-soft" class="primary" type="button">Complete Registration</button>
           <button id="btn-skip-soft" type="button">Continue as Guest</button>`
        : `<p class="muted">Continue with a federated identity provider (handled in system browser / OEM SSO).</p>
           <div class="sso-grid">
             <button type="button" data-sso="apple">Apple SSO</button>
             <button type="button" data-sso="google">Google SSO</button>
             <button type="button" data-sso="console">Console Link</button>
           </div>`;

    root.innerHTML = `<style>${MIGRATION_CSS}</style>
      <section class="card" aria-label="Account Migration and Identity">
        <div class="tabs">
          <button type="button" data-mode="${ACCOUNT_MIGRATION_MODE.MIGRATE}" class="${mode === ACCOUNT_MIGRATION_MODE.MIGRATE ? 'active' : ''}">Migrate Legacy</button>
          <button type="button" data-mode="${ACCOUNT_MIGRATION_MODE.SOFT_REGISTER}" class="${mode === ACCOUNT_MIGRATION_MODE.SOFT_REGISTER ? 'active' : ''}">Soft Register</button>
          <button type="button" data-mode="${ACCOUNT_MIGRATION_MODE.SSO}" class="${mode === ACCOUNT_MIGRATION_MODE.SSO ? 'active' : ''}">SSO Sign-In</button>
        </div>
        ${body}
        ${this.#statusMessage ? `<div class="muted" role="status">${escapeHtml(this.#statusMessage)}</div>` : ''}
      </section>`;

    root.querySelectorAll<HTMLElement>('[data-mode]').forEach((btn: HTMLElement) => {
      btn.addEventListener('click', () => {
        const raw = btn.getAttribute('data-mode');
        this.#mode = isAccountMigrationMode(raw) ? raw : ACCOUNT_MIGRATION_MODE.MIGRATE;
        this.render();
      });
    });

    root.querySelector('#btn-migrate')?.addEventListener('click', () => {
      const email = readElementValue(root.querySelector('#mig-email')).trim();
      const password = readElementValue(root.querySelector('#mig-pass'));
      emitComponentEvent(this, ACCOUNT_UI_EVENT.ACCOUNT_MIGRATION, { action: ACCOUNT_MIGRATION_MODE.MIGRATE, email, hasPassword: Boolean(password) });
    });

    root.querySelector('#btn-soft')?.addEventListener('click', () => {
      const email = readElementValue(root.querySelector('#soft-email')).trim();
      const password = readElementValue(root.querySelector('#soft-pass'));
      emitComponentEvent(this, ACCOUNT_UI_EVENT.ACCOUNT_MIGRATION, { action: ACCOUNT_MIGRATION_MODE.SOFT_REGISTER, email, hasPassword: Boolean(password) });
    });

    root.querySelector('#btn-skip-soft')?.addEventListener('click', () => {
      emitComponentEvent(this, ACCOUNT_UI_EVENT.ACCOUNT_MIGRATION, { action: 'skip-guest' });
    });

    root.querySelectorAll<HTMLElement>('[data-sso]').forEach((btn: HTMLElement) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, ACCOUNT_UI_EVENT.ACCOUNT_MIGRATION, { action: ACCOUNT_MIGRATION_MODE.SSO, provider: btn.getAttribute('data-sso') });
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-account-migration': SbcAccountMigration;
  }
}
