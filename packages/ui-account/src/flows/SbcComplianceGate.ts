import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import type { ComplianceGateKind } from '@openwebclient/core/complianceGate';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy } from '../accountCopy.ts';

/** Configuration controlling compliance gate mode (`tos`, `force-update`, or `session-expired`). */
export interface ComplianceGateConfig {
  kind: Exclude<ComplianceGateKind, 'onboarding'>;
  title?: string;
  body?: string;
  version?: string;
  minVersion?: string;
  updateUrl?: string;
  tosVersion?: string;
}

const getDefaultGateCopy = (kind: ComplianceGateConfig['kind']): { title: string; body: string; primary: string; secondary: string } => {
  if (kind === 'force-update') {
    return {
      title: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_UPDATE_TITLE),
      body: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_UPDATE_BODY),
      primary: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_UPDATE_PRIMARY),
      secondary: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_UPDATE_SECONDARY),
    };
  }
  if (kind === 'session-expired') {
    return {
      title: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_SESSION_TITLE),
      body: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_SESSION_BODY),
      primary: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_SESSION_PRIMARY),
      secondary: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_SESSION_SECONDARY),
    };
  }
  return {
    title: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_TOS_TITLE),
    body: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_TOS_BODY),
    primary: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_TOS_PRIMARY),
    secondary: resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_TOS_SECONDARY),
  };
};

export class SbcComplianceGate extends BaseElement {
  private _config: ComplianceGateConfig = { kind: 'tos' };

  set config(value: ComplianceGateConfig | null | undefined) {
    this._config = value && value.kind ? value : { kind: 'tos' };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const cfg = this._config;
    const defaults = getDefaultGateCopy(cfg.kind);
    const title = cfg.title || defaults.title;
    const body = cfg.body || defaults.body;

    const meta =
      cfg.kind === 'force-update' && (cfg.version || cfg.minVersion)
        ? `${resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_INSTALLED_LABEL)} ${cfg.version || 'unknown'} · ${resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_MIN_REQUIRED_LABEL)} ${cfg.minVersion || 'latest'}`
        : cfg.kind === 'tos' && cfg.tosVersion
          ? `${resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_POLICY_VERSION_LABEL)} ${cfg.tosVersion}`
          : '';

    root.innerHTML = `<style>.gate{background:var(--sbc-surface);border:1px solid var(--sbc-border-strong);border-radius:12px;padding:1.5rem;max-width:520px;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.75rem}
h2{margin:0;font-size:1.25rem}p{margin:0;color:var(--sbc-text-secondary);line-height:1.45}
.meta{font-size:.8rem;color:var(--sbc-text-muted);font-family:var(--sbc-font-mono,monospace)}
.actions{display:flex;gap:.65rem;flex-wrap:wrap;margin-top:.25rem}
button{padding:.55rem 1rem;border-radius:8px;border:none;font-weight:700;cursor:pointer}
.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff)}
.secondary{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong)}
</style><section class="gate" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p>${meta ? `<div class="meta">${escapeHtml(meta)}</div>` : ''}<div class="actions"><button type="button" class="primary" data-action="primary">${escapeHtml(defaults.primary)}</button><button type="button" class="secondary" data-action="secondary">${escapeHtml(defaults.secondary)}</button></div></section>`;

    root.querySelector('button[data-action="primary"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-compliance-action', {
        kind: cfg.kind,
        action: cfg.kind === 'tos' ? 'accept-tos' : cfg.kind === 'force-update' ? 'open-update' : 'reauthenticate',
        tosVersion: cfg.tosVersion,
        updateUrl: cfg.updateUrl,
      });
    });

    root.querySelector('button[data-action="secondary"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-compliance-action', {
        kind: cfg.kind,
        action: cfg.kind === 'force-update' ? 'exit-app' : 'sign-out',
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-compliance-gate': SbcComplianceGate;
  }
}
