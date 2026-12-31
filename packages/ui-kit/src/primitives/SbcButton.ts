import { UI_KIT_EVENTS } from '../uiKitConstants.ts';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

const BUTTON_OBSERVED_ATTRIBUTES = ['label', 'variant', 'disabled', 'busy', 'aria-label'];
const BUTTON_OBSERVED_SET = new Set(BUTTON_OBSERVED_ATTRIBUTES);

/**
 * Shared action button (`<sbc-button>`) with a single-source in-flight busy contract.
 *
 * Busy contract:
 * - Enter busy before async work starts by setting the boolean `busy` attribute or
 *   `button.busy = true` (the property reflects the `busy` attribute). The host exposes
 *   `aria-busy`, the inner native button becomes `disabled` with `aria-busy="true"`, a
 *   decorative spinner (`aria-hidden="true"`) is rendered, and activation is suppressed.
 * - The visible label and accessible name stay intact while busy. Consumers may update
 *   `label` if they need a verb change (for example, "Running…").
 * - Settled convention: clear `button.busy = false` (or remove `busy`) in a `finally` block
 *   after success or failure, restoring the enabled button and `aria-busy="false"`. Do not
 *   keep parallel local loading/disabled flags; keep the label stable (for example, "Re-Run …")
 *   and announce settled outcomes (timestamp, run count, elapsed time) through a separate
 *   `role="status"` / `aria-live="polite"` region owned by the consumer.
 */
export class SbcButton extends BaseElement {
  static get observedAttributes(): string[] {
    return [...BUTTON_OBSERVED_ATTRIBUTES];
  }

  /** Whether the button is in its in-flight busy state; reflects the `busy` attribute. */
  get busy(): boolean {
    return this.hasAttribute('busy');
  }

  set busy(value: boolean) {
    const next = Boolean(value);
    if (next === this.busy) return;
    if (next) this.setAttribute('busy', '');
    else this.removeAttribute('busy');
  }

  connectedCallback(): void {
    this.render();
  }

  attributeChangedCallback(name: string): void {
    if (BUTTON_OBSERVED_SET.has(name)) this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const label = this.getAttribute('label') || this.textContent || 'Action';
    const variant = this.getAttribute('variant') || 'primary';
    const ariaLabel = this.getAttribute('aria-label') || '';
    const busy = this.busy;
    const blocked = this.hasAttribute('disabled') || busy;
    const secondary = variant === 'secondary';

    this.setAttribute('aria-busy', busy ? 'true' : 'false');

    const buttonCss = `
button{font:700 .9rem/1.2 var(--sbc-font-sans,system-ui,sans-serif);padding:.62rem 1.15rem;border-radius:var(--sbc-radius-sm,8px);cursor:pointer;border:1px solid ${secondary ? 'var(--sbc-border-strong,rgba(255,255,255,.16))' : 'transparent'};background:${secondary ? 'var(--sbc-surface-alt,#1b1e28)' : 'var(--sbc-cta-gradient,linear-gradient(180deg,#e50914,#c80710))'};color:${secondary ? 'var(--sbc-text,#f5f7fa)' : 'var(--sbc-on-primary,#fff)'};display:inline-flex;align-items:center;justify-content:center;gap:.5rem}
button:hover:not(:disabled){border-color:${secondary ? 'var(--sbc-border-hover, rgba(255,255,255,.32))' : 'transparent'};background:${secondary ? 'var(--sbc-surface-elevated,#232734)' : 'var(--sbc-primary-hover,#ff2330)'};transform:translateY(-1px)}
button:disabled{opacity:.45;cursor:not-allowed}
button[data-busy="true"]{cursor:progress}
button[data-busy="true"]:disabled{opacity:.72}
.sbc-button-spinner{flex:none;width:.95em;height:.95em;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:sbcButtonSpin .75s linear infinite}
@keyframes sbcButtonSpin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.sbc-button-spinner{animation:none}}
@media (forced-colors:active){button[data-busy="true"]:disabled{border-color:Highlight;color:Highlight}}
`;

    const spinner = busy ? '<span class="sbc-button-spinner" aria-hidden="true"></span>' : '';
    const busyAttr = busy ? ' data-busy="true"' : '';
    const disabledAttr = blocked ? ' disabled' : '';
    const ariaLabelAttr = ariaLabel ? ` aria-label="${escapeHtml(ariaLabel)}"` : '';

    root.innerHTML = `<style>${buttonCss}</style><button type="button" aria-busy="${busy ? 'true' : 'false'}"${ariaLabelAttr}${busyAttr}${disabledAttr}>${spinner}<span class="sbc-button-label">${escapeHtml(label)}</span></button>`;

    root.querySelector('button')?.addEventListener('click', () => {
      if (this.hasAttribute('busy') || this.hasAttribute('disabled')) return;
      emitComponentEvent(this, UI_KIT_EVENTS.ACTIVATE, { label, variant });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-button': SbcButton;
  }
}
