import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import { fetchTextWithTimeout } from '@openwebclient/primitives/http';
import { BaseElement, ensureShadowRoot, escapeHtml, parseJsonRecord, readRecordString } from '../domUtils.ts';

export class SbcAppVersion extends BaseElement {
  connectedCallback(): void {
    void this.loadManifest();
  }

  async loadManifest(): Promise<void> {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const manifestUrl = resolveStaticAssetUrl('/version.json');
    let label = 'Build provenance pending';

    const raw = await fetchTextWithTimeout(manifestUrl, { timeoutMs: 5000 });
    if (this.isConnected === false) return;
    if (raw) {
      const m = parseJsonRecord(raw);
      if (m) {
        const releaseId = readRecordString(m, 'releaseId') || 'dev';
        const commitSha = (readRecordString(m, 'commitSha') || '').slice(0, 8);
        const ref = readRecordString(m, 'ref') || 'local';
        label = `${releaseId} · ${commitSha} (${ref})`;
      } else {
        label = 'Local development build';
      }
    } else {
      label = 'Local development build';
    }

    root.innerHTML = `<style>span{font:600 .74rem/1.3 var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;color:var(--sbc-text-secondary,#cbd2dc);background:var(--sbc-surface-alt,#1b1e28);border:1px solid var(--sbc-border,rgba(255,255,255,.1));border-radius:999px;padding:.25rem .65rem;display:inline-block}</style><span>${escapeHtml(label)}</span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-app-version': SbcAppVersion;
  }
}
