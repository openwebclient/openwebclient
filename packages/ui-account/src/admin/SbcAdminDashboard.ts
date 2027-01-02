import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy } from '../accountCopy.ts';

export class SbcAdminDashboard extends BaseElement {
  private _info: Record<string, unknown> | null = null;

  set serverInfo(val: Record<string, unknown> | null | undefined) { this._info = val || null; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = `<style>.box{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.65rem}
button{width:fit-content;padding:.45rem .8rem;border-radius:8px;border:none;background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);font-weight:700;cursor:pointer}
pre{margin:0;background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);padding:.7rem;border-radius:8px;color:var(--sbc-text-secondary);font-size:.78rem;overflow-x:auto}
</style><div class="box"><strong>${escapeHtml(resolveAccountCopy(ACCOUNT_LABEL_KEY.ADMIN_DASHBOARD_TITLE))}</strong><button type="button" data-action="refresh-library">${escapeHtml(resolveAccountCopy(ACCOUNT_LABEL_KEY.ADMIN_DASHBOARD_SCAN_CTA))}</button><pre>${escapeHtml(JSON.stringify(this._info || { status: 'ready' }, null, 2))}</pre></div>`;

    root.querySelector('button[data-action="refresh-library"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-admin-action', { action: 'refresh-library' });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-admin-dashboard': SbcAdminDashboard;
  }
}
