import { KEYBOARD_KEY } from '@openwebclient/ui-tokens';
import { SBC_UI_CONSTANTS } from '@openwebclient/ui-tokens/styles';
import { asInteractiveElement, BaseElement, ensureShadowRoot, escapeHtml, isKeyboardEventLike, setElementHidden } from '@openwebclient/ui-kit/dom-utils';
import { lookupGlossaryEntry } from './bindGlossaryTooltips.ts';
import type { GlossaryDictionary, GlossaryEntry } from './types.ts';
const GLOSSARY_TERM_STYLES = ':host{display:inline;position:static;font:inherit}.term{appearance:none;display:inline;background:none;border:0;color:inherit;font:inherit;font-weight:inherit;line-height:inherit;padding:0;margin:0;cursor:help;border-radius:3px;text-decoration-line:underline;text-decoration-style:dotted;text-decoration-color:var(--sbc-border-accent,currentColor);text-decoration-thickness:1.5px;text-underline-offset:3px;transition:background-color 140ms ease}.term:hover{background:var(--sbc-tint-subtle,rgba(255,255,255,.08))}.term:focus-visible{background:var(--sbc-tint-subtle,rgba(255,255,255,.1));outline:2px solid var(--sbc-border-accent,#fff);outline-offset:2px}.tip{position:fixed;z-index:var(--sbc-z-tooltip,90);width:min(320px,calc(100vw - 16px));padding:.62rem .75rem;border-radius:10px;background:var(--sbc-surface,#12141c);color:var(--sbc-text,#f5f7fa);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));box-shadow:0 16px 40px rgba(0,0,0,.42);font-size:.78rem;line-height:1.45;text-align:left;pointer-events:none}.tip[data-pinned="true"]{pointer-events:auto}.tip[hidden]{display:none}.tip-head{display:flex;align-items:center;justify-content:space-between;gap:.45rem;margin-bottom:.2rem}.tip-term{font-weight:800;font-size:.8rem}.tip-cat,.tip-exp{color:var(--sbc-text-muted,#8b93a4)}.tip-cat{font-size:.64rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em}.tip-exp{display:block;font-size:.72rem;margin-bottom:.2rem}.tip-def{display:block;color:var(--sbc-text-secondary,#cbd2dc)}@media (forced-colors:active){.tip{border:1px solid CanvasText}}';
/** Inline anti-jitter glossary term trigger with hover-intent hysteresis & viewport-clamped tooltip (`<sbc-glossary-term>`). */
export class SbcGlossaryTerm extends BaseElement {
  static observedAttributes = ['term', 'label'];
  private _dictionary: GlossaryDictionary | null = null;
  private _open = false;
  private _pinned = false;
  private _hoverOpenDelayMs: number = SBC_UI_CONSTANTS.HOVER_INTENT_OPEN_MS;
  private _hoverCloseDelayMs: number = SBC_UI_CONSTANTS.HOVER_INTENT_CLOSE_MS;
  private _openTimer: ReturnType<typeof setTimeout> | null = null;
  private _closeTimer: ReturnType<typeof setTimeout> | null = null;
  private _detachListeners: (() => void) | null = null;

  get term(): string { return this.getAttribute?.('term') ?? ''; }
  set term(val: string) { this.setAttribute?.('term', val); }
  get label(): string { return this.getAttribute?.('label') ?? ''; }
  set label(val: string) { this.setAttribute?.('label', val); }
  get dictionary(): GlossaryDictionary | null { return this._dictionary; }
  set dictionary(dict: GlossaryDictionary | null) { this._dictionary = dict; this.render(); }
  get hoverOpenDelayMs(): number { return this._hoverOpenDelayMs; }
  set hoverOpenDelayMs(ms: number) { this._hoverOpenDelayMs = Math.max(0, Number(ms) || 0); }
  get hoverCloseDelayMs(): number { return this._hoverCloseDelayMs; }
  set hoverCloseDelayMs(ms: number) { this._hoverCloseDelayMs = Math.max(0, Number(ms) || 0); }
  get open(): boolean { return this._open; }
  set open(val: boolean) { this.clearTimers(); this._open = Boolean(val); this._pinned = this._open; this.syncOpenState(); }

  /** Resolves the active `GlossaryEntry` for this element from its dictionary or the global registry. */
  resolveEntry(): GlossaryEntry | null { return lookupGlossaryEntry(this.term, this._dictionary); }

  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  override disconnectedCallback(): void {
    this.clearTimers();
    this._detachListeners?.();
    super.disconnectedCallback();
  }

  private clearTimers(): void {
    if (this._openTimer !== null) { clearTimeout(this._openTimer); this._openTimer = null; }
    if (this._closeTimer !== null) { clearTimeout(this._closeTimer); this._closeTimer = null; }
  }

  private closeNow(): void {
    this.clearTimers();
    this._open = false;
    this._pinned = false;
    this.syncOpenState();
  }

  private attachGlobalListeners(): void {
    if (this._detachListeners || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;

    const onKey = (ev: KeyboardEvent): void => { if (this._open && ev.key === KEYBOARD_KEY.ESCAPE) this.closeNow(); };
    const onDocClick = (ev: MouseEvent): void => {
      if (this._open && !(typeof ev.composedPath === 'function' ? ev.composedPath() : []).includes(this)) this.closeNow();
    };
    const onViewport = (): void => { if (this._open) { if (this._pinned) this.positionTooltip(); else this.closeNow(); } };

    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onDocClick);
    const hasWin = typeof window !== 'undefined' && typeof window.addEventListener === 'function';
    if (hasWin) {
      window.addEventListener('scroll', onViewport, { capture: true, passive: true });
      window.addEventListener('resize', onViewport, { passive: true });
    }

    this._detachListeners = () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onDocClick);
      if (hasWin) {
        window.removeEventListener('scroll', onViewport, { capture: true });
        window.removeEventListener('resize', onViewport);
      }
      this._detachListeners = null;
    };
  }

  private positionTooltip(): void {
    const root = this.shadowRoot;
    if (!root || typeof window === 'undefined') return;
    const trigger = asInteractiveElement(root.querySelector('[data-glossary-trigger]'));
    const tip = asInteractiveElement(root.querySelector('[data-glossary-tooltip]'));
    if (!trigger || !tip || typeof trigger.getBoundingClientRect !== 'function') return;

    tip.style['visibility'] = 'hidden';
    const tr = trigger.getBoundingClientRect();
    const measured = typeof tip.getBoundingClientRect === 'function' ? tip.getBoundingClientRect() : null;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;

    const tipW = measured && measured.width > 0 ? measured.width : Math.min(320, Math.max(160, vw - 16));
    const tipH = measured && measured.height > 0 ? measured.height : 96;
    const placeBelow = tr.bottom + 10 + tipH <= vh - 8 || tr.top < tipH + 18;
    tip.style['left'] = `${Math.round(Math.max(8, Math.min(tr.left, vw - tipW - 8)))}px`;
    tip.style['top'] = `${Math.round(placeBelow ? tr.bottom + 10 : Math.max(8, tr.top - tipH - 10))}px`;
    tip.style['visibility'] = 'visible';
  }

  private syncOpenState(): void {
    if (this._open) this.attachGlobalListeners();
    else this._detachListeners?.();

    const root = this.shadowRoot;
    if (!root) return;
    const trigger = root.querySelector('[data-glossary-trigger]');
    const tip = root.querySelector('[data-glossary-tooltip]');
    if (trigger) trigger.setAttribute('aria-expanded', this._open ? 'true' : 'false');
    if (tip) {
      setElementHidden(tip, !this._open);
      tip.setAttribute?.('data-pinned', this._pinned ? 'true' : 'false');
      if (this._open) this.positionTooltip();
    }
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const entry = this.resolveEntry();
    const displayLabel = this.label || entry?.term || this.term;
    const category = entry?.category ? `<span class="tip-cat">${escapeHtml(entry.category)}</span>` : '';
    const expansion = entry?.formalExpansion ? `<span class="tip-exp">${escapeHtml(entry.formalExpansion)}</span>` : '';

    root.innerHTML = `<style>${GLOSSARY_TERM_STYLES}</style><button type="button" class="term" data-glossary-trigger tabindex="0" aria-describedby="tip" aria-expanded="${this._open ? 'true' : 'false'}">${escapeHtml(displayLabel)}</button><span id="tip" class="tip" role="tooltip" data-glossary-tooltip data-pinned="${this._pinned ? 'true' : 'false'}"${this._open ? '' : ' hidden'}><span class="tip-head"><strong class="tip-term">${escapeHtml(entry?.term || displayLabel)}</strong>${category}</span>${expansion}<span class="tip-def">${escapeHtml(entry?.definition ?? '')}</span></span>`;

    const trigger = root.querySelector('[data-glossary-trigger]');
    trigger?.addEventListener('mouseenter', () => {
      if (this._closeTimer !== null) { clearTimeout(this._closeTimer); this._closeTimer = null; }
      if (!this._open) this._openTimer = setTimeout(() => { this._openTimer = null; this._open = true; this.syncOpenState(); }, this._hoverOpenDelayMs);
    });
    trigger?.addEventListener('mouseleave', () => {
      if (this._openTimer !== null) { clearTimeout(this._openTimer); this._openTimer = null; }
      if (!this._pinned && this._open) this._closeTimer = setTimeout(() => { this._closeTimer = null; this._open = false; this.syncOpenState(); }, this._hoverCloseDelayMs);
    });

    trigger?.addEventListener('focus', () => { this.clearTimers(); this._open = true; this.syncOpenState(); });
    trigger?.addEventListener('blur', () => { this.clearTimers(); if (!this._pinned) { this._open = false; this.syncOpenState(); } });

    trigger?.addEventListener('click', (ev) => { ev.stopPropagation?.(); this.clearTimers(); this._pinned = !this._pinned; this._open = this._pinned; this.syncOpenState(); });
    trigger?.addEventListener('keydown', (ev) => { if (isKeyboardEventLike(ev) && ev.key === KEYBOARD_KEY.ESCAPE) this.closeNow(); });
  }
}

declare global { interface HTMLElementTagNameMap { 'sbc-glossary-term': SbcGlossaryTerm; } }
