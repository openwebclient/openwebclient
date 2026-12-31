import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

/** Canonical visual tone values supported by `<sbc-badge>`. */
export const BADGE_TONE = /*#__PURE__*/ Object.freeze({
  INFO: 'info',
  LIVE: 'live',
  WARN: 'warn',
  DANGER: 'danger',
  MUTED: 'muted',
} as const);

/** Visual tone supported by `<sbc-badge>`. */
export type BadgeTone = (typeof BADGE_TONE)[keyof typeof BADGE_TONE];

const BADGE_TONES: ReadonlySet<string> = new Set(Object.values(BADGE_TONE));

/** Runtime type guard verifying whether a value is a canonical `BadgeTone`. */
export const isBadgeTone = (value: unknown): value is BadgeTone =>
  typeof value === 'string' && BADGE_TONES.has(value);

const TONE_COLORS: Readonly<Record<BadgeTone, { bg: string; fg: string }>> = {
  info: { bg: 'var(--sbc-surface-alt,#1b1e28)', fg: 'var(--sbc-text,#f5f7fa)' },
  live: { bg: 'var(--sbc-danger,#e50914)', fg: 'var(--sbc-on-primary,#fff)' },
  warn: { bg: 'var(--sbc-warn-surface,#78350f)', fg: 'var(--sbc-warn-text,#fde68a)' },
  danger: { bg: 'var(--sbc-danger-surface,#7f1d1d)', fg: 'var(--sbc-danger-text,#fecaca)' },
  muted: { bg: 'var(--sbc-surface,#14161d)', fg: 'var(--sbc-text-secondary,#cbd2dc)' },
};

const resolveBadgeTone = (raw: string | null): BadgeTone => (isBadgeTone(raw) ? raw : BADGE_TONE.INFO);

export class SbcBadge extends BaseElement {
  static get observedAttributes(): string[] { return ['label', 'tone']; }
  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const label = this.getAttribute('label') || this.textContent || '';
    const colors = TONE_COLORS[resolveBadgeTone(this.getAttribute('tone'))];

    root.innerHTML = `<style>.pill{display:inline-flex;align-items:center;padding:.16rem .5rem;border-radius:999px;font:700 .72rem/1.2 var(--sbc-font-sans,system-ui,sans-serif);letter-spacing:.03em;background:${colors.bg};color:${colors.fg};border:1px solid var(--sbc-border,rgba(255,255,255,.1))}</style><span class="pill">${escapeHtml(label)}</span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-badge': SbcBadge;
  }
}
