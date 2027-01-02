import { COMPLIANCE_GATE_KIND, type ComplianceGateKind } from '@openwebclient/data-types/account';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { ACCOUNT_LABEL_KEY, type AccountLabelKey, resolveAccountCopy } from '../accountCopy.ts';

/** Closed-world compliance gate kinds supported by `<sbc-compliance-gate>`. */
export type ComplianceGateDialogKind = Exclude<ComplianceGateKind, typeof COMPLIANCE_GATE_KIND.ONBOARDING>;

/** Configuration controlling compliance gate mode (`tos`, `force-update`, or `session-expired`). */
export interface ComplianceGateConfig {
  kind: ComplianceGateDialogKind;
  title?: string;
  body?: string;
  version?: string;
  minVersion?: string;
  updateUrl?: string;
  tosVersion?: string;
}

interface GateCopyKeyEntry {
  readonly title: AccountLabelKey;
  readonly body: AccountLabelKey;
  readonly primary: AccountLabelKey;
  readonly secondary: AccountLabelKey;
}

const GATE_COPY_KEYS: Readonly<Record<ComplianceGateDialogKind, GateCopyKeyEntry>> = /*#__PURE__*/ Object.freeze({
  [COMPLIANCE_GATE_KIND.FORCE_UPDATE]: {
    title: ACCOUNT_LABEL_KEY.COMPLIANCE_UPDATE_TITLE,
    body: ACCOUNT_LABEL_KEY.COMPLIANCE_UPDATE_BODY,
    primary: ACCOUNT_LABEL_KEY.COMPLIANCE_UPDATE_PRIMARY,
    secondary: ACCOUNT_LABEL_KEY.COMPLIANCE_UPDATE_SECONDARY,
  },
  [COMPLIANCE_GATE_KIND.SESSION_EXPIRED]: {
    title: ACCOUNT_LABEL_KEY.COMPLIANCE_SESSION_TITLE,
    body: ACCOUNT_LABEL_KEY.COMPLIANCE_SESSION_BODY,
    primary: ACCOUNT_LABEL_KEY.COMPLIANCE_SESSION_PRIMARY,
    secondary: ACCOUNT_LABEL_KEY.COMPLIANCE_SESSION_SECONDARY,
  },
  [COMPLIANCE_GATE_KIND.TOS]: {
    title: ACCOUNT_LABEL_KEY.COMPLIANCE_TOS_TITLE,
    body: ACCOUNT_LABEL_KEY.COMPLIANCE_TOS_BODY,
    primary: ACCOUNT_LABEL_KEY.COMPLIANCE_TOS_PRIMARY,
    secondary: ACCOUNT_LABEL_KEY.COMPLIANCE_TOS_SECONDARY,
  },
});

const getDefaultGateCopy = (kind: ComplianceGateConfig['kind']): { title: string; body: string; primary: string; secondary: string } => {
  const keys = GATE_COPY_KEYS[kind] ?? GATE_COPY_KEYS[COMPLIANCE_GATE_KIND.TOS];
  return {
    title: resolveAccountCopy(keys.title),
    body: resolveAccountCopy(keys.body),
    primary: resolveAccountCopy(keys.primary),
    secondary: resolveAccountCopy(keys.secondary),
  };
};

export class SbcComplianceGate extends BaseElement {
  private _config: ComplianceGateConfig = { kind: COMPLIANCE_GATE_KIND.TOS };

  set config(value: ComplianceGateConfig | null | undefined) {
    this._config = value && value.kind ? value : { kind: COMPLIANCE_GATE_KIND.TOS };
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
      cfg.kind === COMPLIANCE_GATE_KIND.FORCE_UPDATE && (cfg.version || cfg.minVersion)
        ? `${resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_INSTALLED_LABEL)} ${cfg.version || 'unknown'} · ${resolveAccountCopy(ACCOUNT_LABEL_KEY.COMPLIANCE_MIN_REQUIRED_LABEL)} ${cfg.minVersion || 'latest'}`
        : cfg.kind === COMPLIANCE_GATE_KIND.TOS && cfg.tosVersion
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
        action: cfg.kind === COMPLIANCE_GATE_KIND.TOS ? 'accept-tos' : cfg.kind === COMPLIANCE_GATE_KIND.FORCE_UPDATE ? 'open-update' : 'reauthenticate',
        tosVersion: cfg.tosVersion,
        updateUrl: cfg.updateUrl,
      });
    });

    root.querySelector('button[data-action="secondary"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-compliance-action', {
        kind: cfg.kind,
        action: cfg.kind === COMPLIANCE_GATE_KIND.FORCE_UPDATE ? 'exit-app' : 'sign-out',
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-compliance-gate': SbcComplianceGate;
  }
}
