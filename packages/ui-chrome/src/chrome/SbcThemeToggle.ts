import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { CHROME_LABEL_KEY, resolveChromeCopy } from './chromeCopy.ts';
import { SBC_DATA_ATTRS, SBC_EVENTS, THEME_POLARITY, isThemePolarity } from '@openwebclient/ui-tokens';
import {
  applyDisplayTheme,
  DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  isSbcThemeMode,
  resolveInitialTheme,
  toggleTheme,
  type SbcThemeMode,
} from '@openwebclient/ui-tokens/theme';

const SUN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const MOON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

const THEME_TOGGLE_STYLES = ':host{display:inline-flex}.toggle{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border-radius:999px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));background:var(--sbc-surface-glass,rgba(11,12,16,.86));backdrop-filter:blur(16px);color:var(--sbc-text,#f5f7fa);cursor:pointer;touch-action:manipulation;box-shadow:0 8px 24px rgba(0,0,0,.28);transition:border-color 140ms ease,background 140ms ease,transform 120ms ease}.toggle:hover,.toggle:focus-visible{border-color:var(--sbc-border-accent,#fff);background:var(--sbc-surface-hover,rgba(255,255,255,.14));box-shadow:var(--sbc-focus-glow,0 0 0 2px #fff);outline:none}.toggle:active{transform:scale(.96)}@media (prefers-reduced-motion:reduce){.toggle{transition:none}}@media (forced-colors:active){.toggle{border:1px solid CanvasText}}';

/** Accessible Dark <-> Light display theme switcher Custom Element (`<sbc-theme-toggle>`). */
export class SbcThemeToggle extends BaseElement {
  static observedAttributes = ['storage-key', 'mode'];

  private _storageKey = DEFAULT_DISPLAY_THEME_STORAGE_KEY;
  private _mode: SbcThemeMode = THEME_POLARITY.DARK;

  get storageKey(): string { return this.getAttribute?.('storage-key') || this._storageKey; }
  set storageKey(val: string) { this._storageKey = String(val || DEFAULT_DISPLAY_THEME_STORAGE_KEY); this.syncFromEnvironment(); }
  get mode(): SbcThemeMode { return this._mode; }
  set mode(val: SbcThemeMode) {
    this._mode = val === THEME_POLARITY.LIGHT ? THEME_POLARITY.LIGHT : THEME_POLARITY.DARK;
    applyDisplayTheme(this._mode, this.storageKey);
    this.render();
  }

  connectedCallback(): void {
    this.syncFromEnvironment();
  }

  attributeChangedCallback(name: string, _prev: string | null, next: string | null): void {
    if (name === 'mode' && isThemePolarity(next)) {
      this._mode = next;
      this.render();
    } else if (name === 'storage-key') {
      this.syncFromEnvironment();
    }
  }

  private syncFromEnvironment(): void {
    const attrMode = this.getAttribute?.('mode');
    const docMode = typeof document !== 'undefined' ? document.documentElement?.getAttribute?.(SBC_DATA_ATTRS.THEME) : null;
    if (isSbcThemeMode(attrMode)) this._mode = attrMode;
    else if (isSbcThemeMode(docMode)) this._mode = docMode;
    else this._mode = resolveInitialTheme(this.storageKey);
    this.render();
  }

  /** Supports programmatic `el.click()` on the host element by delegating to `toggle()`. */
  override click(): void {
    this.toggle();
  }

  /** Flips the active display polarity, persists it, and emits `sbc-theme-change`. */
  toggle(): SbcThemeMode {
    const next = typeof document !== 'undefined'
      ? toggleTheme(this.storageKey)
      : (this._mode === THEME_POLARITY.LIGHT ? THEME_POLARITY.DARK : THEME_POLARITY.LIGHT);
    this._mode = next;
    this.render();
    emitComponentEvent(this, SBC_EVENTS.THEME_CHANGE, { mode: next });
    return next;
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const isLight = this._mode === THEME_POLARITY.LIGHT;
    const title = resolveChromeCopy(isLight ? CHROME_LABEL_KEY.THEME_TOGGLE_DARK : CHROME_LABEL_KEY.THEME_TOGGLE_LIGHT);
    const ariaLabel = resolveChromeCopy(CHROME_LABEL_KEY.THEME_TOGGLE_ARIA);

    this.setAttribute?.('aria-pressed', isLight ? 'true' : 'false');
    this.setAttribute?.('aria-label', ariaLabel);
    root.innerHTML = `<style>${THEME_TOGGLE_STYLES}</style><button type="button" class="toggle" data-action="toggle-theme" aria-label="${ariaLabel}" aria-pressed="${isLight ? 'true' : 'false'}" title="${title}">${isLight ? MOON_SVG : SUN_SVG}</button>`;
    root.querySelector('button[data-action="toggle-theme"]')?.addEventListener('click', () => { this.toggle(); });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-theme-toggle': SbcThemeToggle;
  }
}
