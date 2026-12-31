import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import { fetchTextWithTimeout } from '@openwebclient/primitives/http';
import { BaseElement, ensureShadowRoot } from '../domUtils.ts';
import {
  VERSION_CHECK_STATUS,
  isVersionCheckStatus,
  parseVersionManifest,
  renderAppVersionMarkup,
  type VersionCheckStatus,
  type VersionManifestInfo,
} from './appVersionHelpers.ts';

export { VERSION_CHECK_STATUS, isVersionCheckStatus, type VersionCheckStatus, type VersionManifestInfo };

const fetchNoStoreText = (url: string): Promise<string | null> =>
  fetchTextWithTimeout(
    url,
    typeof fetch === 'function'
      ? { timeoutMs: 5000, fetchImpl: (u, init) => fetch(u, { ...init, cache: 'no-store' }) }
      : { timeoutMs: 5000 },
  );

/** Displays booted build provenance (`releaseId`, short `commitSha`, `ref`, `builtAt`) with Copy SHA and live version check. */
export class SbcAppVersion extends BaseElement {
  private manifest: VersionManifestInfo | null = null;
  private loaded = false;
  private checkStatus: VersionCheckStatus = VERSION_CHECK_STATUS.IDLE;
  private copied = false;
  private copyTimer: ReturnType<typeof setTimeout> | null = null;
  private boundClick: ((e: Event) => void) | null = null;

  connectedCallback(): void {
    this.bindRootEvents();
    this.render();
    void this.loadManifest();
  }

  override disconnectedCallback(): void {
    if (this.copyTimer !== null) {
      clearTimeout(this.copyTimer);
      this.copyTimer = null;
    }
    super.disconnectedCallback();
  }

  async loadManifest(): Promise<void> {
    const root = ensureShadowRoot(this);
    if (!root) return;
    this.bindRootEvents();

    const raw = await fetchTextWithTimeout(resolveStaticAssetUrl('/version.json'), { timeoutMs: 5000 });
    if (this.isConnected === false) return;

    this.manifest = parseVersionManifest(raw);
    this.loaded = true;
    this.render();
  }

  async checkLatest(): Promise<VersionCheckStatus> {
    this.checkStatus = VERSION_CHECK_STATUS.CHECKING;
    this.render();

    const url = resolveStaticAssetUrl(`/version.json?cb=${Date.now()}`);
    const raw = await fetchNoStoreText(url);
    if (this.isConnected === false) return this.checkStatus;

    const latest = parseVersionManifest(raw);
    if (!latest) {
      this.checkStatus = VERSION_CHECK_STATUS.ERROR;
      this.render();
      return this.checkStatus;
    }

    const bootedSha = this.manifest?.commitSha ?? '';
    this.checkStatus =
      bootedSha && latest.commitSha && latest.commitSha !== bootedSha
        ? VERSION_CHECK_STATUS.UPDATE_AVAILABLE
        : VERSION_CHECK_STATUS.UP_TO_DATE;
    this.render();
    return this.checkStatus;
  }

  async copySha(): Promise<boolean> {
    const sha = this.manifest?.commitSha ?? '';
    if (!sha) return false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(sha);
      }
      this.copied = true;
      this.render();
      if (this.copyTimer !== null) clearTimeout(this.copyTimer);

      this.copyTimer = setTimeout(() => {
        this.copied = false;
        this.copyTimer = null;
        if (this.isConnected) this.render();
      }, 2000);
      return true;
    } catch {
      return false;
    }
  }

  private bindRootEvents(): void {
    const root = ensureShadowRoot(this);
    if (!root || this.boundClick || typeof root.addEventListener !== 'function') return;

    const onClick = (e: Event): void => {
      const target = e.target;
      if (!target || !(target instanceof Element)) return;

      const btn = target.closest('button[data-action]');
      const action = btn?.getAttribute('data-action');
      if (action === 'copy-sha') void this.copySha();
      else if (action === 'check-latest') void this.checkLatest();
      else if (action === 'reload' && typeof window !== 'undefined' && window.location) window.location.reload();
    };

    this.boundClick = onClick;
    root.addEventListener('click', onClick);
    this.registerCleanup(() => {
      if (typeof root.removeEventListener === 'function') root.removeEventListener('click', onClick);
      this.boundClick = null;
    });
  }

  private render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    root.innerHTML = renderAppVersionMarkup({
      manifest: this.manifest,
      loaded: this.loaded,
      status: this.checkStatus,
      copied: this.copied,
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-app-version': SbcAppVersion;
  }
}
