import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';
import { lookupGlossaryEntry } from './bindGlossaryTooltips.ts';
import type { GlossaryDictionary, GlossaryEntry } from './types.ts';

const GLOSSARY_TERM_STYLES = `
:host{display:inline-block;position:relative;vertical-align:baseline;font-family:inherit}
.term{appearance:none;background:none;border:0;border-bottom:1.5px dotted var(--sbc-border-accent,currentColor);color:inherit;font:inherit;font-weight:600;padding:0 .06em;margin:0;cursor:help;border-radius:3px;line-height:inherit;text-align:inherit}
.term:hover,.term:focus-visible{background:var(--sbc-tint-subtle,rgba(255,255,255,.08));outline:2px solid var(--sbc-border-accent,#fff);outline-offset:1px}
.tip{position:fixed;z-index:var(--sbc-z-tooltip,90);width:min(320px,calc(100vw - 16px));padding:.62rem .75rem;border-radius:10px;background:var(--sbc-surface,#12141c);color:var(--sbc-text,#f5f7fa);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));box-shadow:0 16px 40px rgba(0,0,0,.42);font-size:.78rem;line-height:1.45;text-align:left;pointer-events:auto}
.tip[hidden]{display:none}
.tip-head{display:flex;align-items:center;justify-content:space-between;gap:.45rem;margin-bottom:.25rem}
.tip-term{font-weight:800;font-size:.8rem;color:var(--sbc-text,#f5f7fa)}
.tip-cat{font-size:.64rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--sbc-text-muted,#8b93a4)}
.tip-def{display:block;color:var(--sbc-text-secondary,#cbd2dc)}
@media (forced-colors:active){.tip{border:1px solid CanvasText}}
`;

/** Inline single-source glossary definition trigger + viewport-clamped tooltip (`<sbc-glossary-term>`). */
export class SbcGlossaryTerm extends BaseElement {
  static observedAttributes = ['term', 'label'];

  private _dictionary: GlossaryDictionary | null = null;
  private _open = false;
  private _pinned = false;
  private _docBound = false;

  get term(): string { return this.getAttribute?.('term') ?? ''; }
  set term(val: string) { this.setAttribute?.('term', val); }
  get label(): string { return this.getAttribute?.('label') ?? ''; }
  set label(val: string) { this.setAttribute?.('label', val); }
  get dictionary(): GlossaryDictionary | null { return this._dictionary; }
  set dictionary(dict: GlossaryDictionary | null) { this._dictionary = dict; this.render(); }
  get open(): boolean { return this._open; }
  set open(val: boolean) { this._open = Boolean(val); this._pinned = this._open; this.syncOpenState(); }

  /** Resolves the active `GlossaryEntry` for this element from its dictionary or the global registry. */
  resolveEntry(): GlossaryEntry | null {
    return lookupGlossaryEntry(this.term, this._dictionary);
  }

  connectedCallback(): void {
    this.bindGlobalDismiss();
    this.render();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  private bindGlobalDismiss(): void {
    if (this._docBound || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    this._docBound = true;

    const onKey = (ev: KeyboardEvent): void => {
      if (this._open && ev.key === 'Escape') { this._open = false; this._pinned = false; this.syncOpenState(); }
    };
    const onDocClick = (ev: MouseEvent): void => {
      if (!this._open) return;
      const path = typeof ev.composedPath === 'function' ? ev.composedPath() : [];
      if (!path.includes(this)) { this._open = false; this._pinned = false; this.syncOpenState(); }
    };

    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onDocClick);
    this.registerCleanup(() => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onDocClick);
      this._docBound = false;
    });
  }

  private positionTooltip(): void {
    const root = this.shadowRoot;
    if (!root || typeof window === 'undefined') return;

    const trigger = root.querySelector('[data-glossary-trigger]') as HTMLElement | null;
    const tip = root.querySelector('[data-glossary-tooltip]') as HTMLElement | null;
    if (!trigger || !tip || typeof trigger.getBoundingClientRect !== 'function') return;

    const tr = trigger.getBoundingClientRect();
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const tipW = Math.min(320, Math.max(160, vw - 16));

    const left = Math.max(8, Math.min(tr.left, vw - tipW - 8));
    const preferTop = tr.bottom + 120 > vh && tr.top > 120;
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(preferTop ? Math.max(8, tr.top - 104) : tr.bottom + 8)}px`;
  }

  private syncOpenState(): void {
    const root = this.shadowRoot;
    if (!root) return;
    const trigger = root.querySelector('[data-glossary-trigger]');
    const tip = root.querySelector('[data-glossary-tooltip]') as HTMLElement | null;
    if (trigger) trigger.setAttribute('aria-expanded', this._open ? 'true' : 'false');
    if (tip) {
      tip.hidden = !this._open;
      if (this._open) { tip.removeAttribute?.('hidden'); this.positionTooltip(); }
      else tip.setAttribute?.('hidden', '');
    }
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const entry = this.resolveEntry();
    const displayLabel = this.label || entry?.term || this.term;
    const definition = entry?.definition ?? '';
    const category = entry?.category ? `<span class="tip-cat">${escapeHtml(entry.category)}</span>` : '';

    root.innerHTML = `<style>${GLOSSARY_TERM_STYLES}</style><button type="button" class="term" data-glossary-trigger tabindex="0" aria-describedby="tip" aria-expanded="${this._open ? 'true' : 'false'}">${escapeHtml(displayLabel)}</button><span id="tip" class="tip" role="tooltip" data-glossary-tooltip${this._open ? '' : ' hidden'}><span class="tip-head"><strong class="tip-term">${escapeHtml(entry?.term || displayLabel)}</strong>${category}</span><span class="tip-def">${escapeHtml(definition)}</span></span>`;

    const trigger = root.querySelector('[data-glossary-trigger]');
    trigger?.addEventListener('mouseenter', () => { this._open = true; this.syncOpenState(); });
    trigger?.addEventListener('mouseleave', () => { if (!this._pinned) { this._open = false; this.syncOpenState(); } });
    trigger?.addEventListener('focus', () => { this._open = true; this.syncOpenState(); });
    trigger?.addEventListener('blur', () => { if (!this._pinned) { this._open = false; this.syncOpenState(); } });

    trigger?.addEventListener('click', (ev) => {
      ev.stopPropagation?.();
      this._pinned = !this._pinned;
      this._open = this._pinned;
      this.syncOpenState();
    });
    trigger?.addEventListener('keydown', (ev) => {
      if ((ev as KeyboardEvent).key === 'Escape') { this._open = false; this._pinned = false; this.syncOpenState(); }
    });
  }
}
