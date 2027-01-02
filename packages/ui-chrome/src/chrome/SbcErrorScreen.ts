import { SBC_EVENTS } from '@openwebclient/ui-tokens';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { normalizeErrorScreenInfo } from './errorRecoveryMap.ts';
import { CHROME_LABEL_KEY, resolveChromeCopy } from './chromeCopy.ts';
import type { ErrorScreenActionConfig, ErrorScreenInfo } from './types.ts';

export { ERROR_RECOVERY_PROFILES, type ErrorRecoveryProfile } from './errorRecoveryMap.ts';
export type { ErrorScreenActionConfig, ErrorScreenInfo, ErrorScreenRecoveryAction } from './types.ts';

/** Canonical OpenClient error-code prefixes mapped to recovery CTA strategies. */
export const ERROR_CODE_PREFIX = /*#__PURE__*/ Object.freeze({
  NETWORK: 'ERR-NET-',
  AUTH: 'ERR-AUTH-',
} as const);

const DEFAULT_ERROR: ErrorScreenInfo = {
  code: 'ERR-SRV-500',
  category: 'unknown',
  title: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_DEFAULT_TITLE),
  message: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_DEFAULT_MESSAGE),
  retryable: true,
};

const resolveErrorActions = (err: ErrorScreenInfo): ReadonlyArray<ErrorScreenActionConfig> => {
  if (err.actions && err.actions.length > 0) return err.actions;

  const list: ErrorScreenActionConfig[] = [];

  if (err.category === 'network' || err.code?.startsWith(ERROR_CODE_PREFIX.NETWORK)) {
    list.push({ action: 'reconnect', label: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_RECONNECT), primary: true });
  }

  if (err.category === 'auth' || err.code?.startsWith(ERROR_CODE_PREFIX.AUTH)) {
    list.push({ action: 'reauth', label: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_REAUTH), primary: list.length === 0 });
  }

  if (err.retryable) {
    list.push({ action: 'retry', label: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_RETRY), primary: list.length === 0 });
  }

  list.push({ action: 'home', label: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_HOME), primary: list.length === 0 });

  if (err.correlationId || err.code) {
    list.push({ action: 'copy-code', label: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_COPY_CODE) });
  }

  return list;
};

const renderActionButton = (cfg: ErrorScreenActionConfig): string =>
  `<button type="button"${cfg.primary ? ' class="primary"' : ''} data-recovery="${escapeHtml(cfg.action)}">${escapeHtml(cfg.label)}</button>`;

const copyDiagnosticCode = (err: ErrorScreenInfo): void => {
  const diagnostic = err.correlationId ? `${err.code || 'ERR'} (${err.correlationId})` : (err.code || 'ERR');
  const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  if (clipboard && typeof clipboard.writeText === 'function') {
    void clipboard.writeText(diagnostic).catch(() => undefined);
  }
};

export class SbcErrorScreen extends BaseElement {
  private _error: ErrorScreenInfo | null = null;

  set errorInfo(val: ErrorScreenInfo | null | undefined) {
    this._error = val || null;
    this.render();
  }

  get errorInfo(): ErrorScreenInfo | null {
    return this._error;
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const err: ErrorScreenInfo = normalizeErrorScreenInfo(this._error);
    const actions = resolveErrorActions(err);
    const titleHtml = err.title ? `<h2 class="title">${escapeHtml(err.title)}</h2>` : '';
    const corrHtml = err.correlationId
      ? `<span class="corr" data-correlation-id="${escapeHtml(err.correlationId)}">${escapeHtml(resolveChromeCopy(CHROME_LABEL_KEY.ERROR_REF_PREFIX))} ${escapeHtml(err.correlationId)}</span>`
      : '';

    root.innerHTML = `<style>.box{background:var(--sbc-surface);border:1px solid var(--sbc-danger,#e50914);border-radius:12px;padding:1.5rem;max-width:540px;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.65rem}
.meta{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap}
.code,.corr{font:700 .78rem var(--sbc-font-mono,monospace);color:var(--sbc-accent-soft,#fda4af)}
.corr{opacity:.85}
.title{margin:0;font-size:1.1rem;font-weight:700;color:var(--sbc-text)}
.actions{display:flex;gap:.6rem;margin-top:.5rem;flex-wrap:wrap}
button{padding:.5rem .9rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);font-weight:700;cursor:pointer}
button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
</style><div class="box" role="alert" aria-live="assertive"><div class="meta"><span class="code">${escapeHtml((err.category || 'error').toUpperCase())} · ${escapeHtml(err.code || 'ERR-SRV-500')}</span>${corrHtml}</div>${titleHtml}<strong class="message">${escapeHtml(err.message || DEFAULT_ERROR.message)}</strong><div class="actions">${actions.map(renderActionButton).join('')}</div></div>`;

    root.querySelectorAll('button[data-recovery]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-recovery');
        if (action === 'copy-code') copyDiagnosticCode(err);
        emitComponentEvent(this, SBC_EVENTS.ERROR_RECOVERY, { action, error: err });
      });
    });

    if (err.autoFocus !== false) {
      const target = root.querySelector('button.primary') ?? root.querySelector('button[data-recovery]');
      if (target && 'focus' in target && typeof target.focus === 'function') {
        target.focus();
      }
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-error-screen': SbcErrorScreen;
  }
}
