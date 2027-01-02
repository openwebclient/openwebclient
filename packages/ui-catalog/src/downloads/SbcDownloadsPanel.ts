import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { CATALOG_LABEL_KEY, resolveCatalogCopy, type CatalogLabelKey } from '../catalogCopy.ts';

/** Offline download entry fields rendered by `SbcDownloadsPanel`. */
export interface DownloadPanelItem {
  readonly id?: string;
  readonly title?: string;
  readonly status?: string;
  readonly progressPct?: number;
  readonly downloadUrl?: string | null;
  readonly expiresInHours?: number;
  readonly savedAt?: number;
}

/** Offline download queue and expiry manager Web Component (`<sbc-downloads-panel>`). */
export class SbcDownloadsPanel extends BaseElement {
  private _list: ReadonlyArray<DownloadPanelItem> = [];

  set downloads(list: ReadonlyArray<DownloadPanelItem> | null | undefined) {
    this._list = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const list = this._list || [];
    const copy = (key: CatalogLabelKey): string => escapeHtml(resolveCatalogCopy(key));

    root.innerHTML = `<style>.box{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.5rem}
.item{display:flex;justify-content:space-between;align-items:center;background:var(--sbc-surface-deep);padding:.5rem .7rem;border-radius:8px;font-variant-numeric:tabular-nums}
button{padding:.3rem .65rem;border-radius:6px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:600}
.muted{color:var(--sbc-text-muted);font-size:.85rem}
</style><div class="box"><strong>${copy(CATALOG_LABEL_KEY.DOWNLOADS_TITLE)} (${list.length})</strong>${list.length === 0 ? `<div class="muted">${copy(CATALOG_LABEL_KEY.DOWNLOADS_EMPTY)}</div>` : list.map((d) => `<div class="item"><span>${escapeHtml(d.title)} (${d.progressPct || 100}% · ${copy(CATALOG_LABEL_KEY.DOWNLOADS_EXPIRES_PREFIX)} ${d.expiresInHours}h)</span><button type="button" data-id="${escapeHtml(d.id)}">${copy(CATALOG_LABEL_KEY.DOWNLOADS_REMOVE)}</button></div>`).join('')}</div>`;

    root.querySelectorAll('button[data-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-download-action', { action: 'remove', itemId: btn.getAttribute('data-id') });
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-downloads-panel': SbcDownloadsPanel;
  }
}
