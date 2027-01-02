import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { getThemeCatalogEntry, loadThemePreset, THEME_CATALOG } from '@openwebclient/ui-tokens/catalog';
import { applyTheme, getActiveTheme } from '@openwebclient/ui-tokens/theme';
import { DEVTOOLS_LABEL_KEY, resolveDevToolsCopy } from '../devtools/devToolsCopy.ts';

/** CSS rules for the theme preset catalog, color swatches, polarity toggle, and forced-colors support. */
export const THEME_SECTION_STYLES = `.polarity-btn{min-height:32px;padding:.2rem .6rem;border-radius:999px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));background:var(--sbc-surface-elevated,rgba(255,255,255,.06));color:var(--sbc-text,#f5f7fa);font-size:.7rem;font-weight:700;cursor:pointer}.theme-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.38rem}.theme-chip{display:flex;align-items:center;justify-content:space-between;gap:.4rem;min-height:36px;padding:.28rem .52rem;border-radius:8px;border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-elevated,rgba(255,255,255,.05));color:var(--sbc-textSecondary,#cbd2dc);font-size:.7rem;font-weight:600;cursor:pointer;text-align:left;font-family:inherit}.theme-chip.active{background:var(--sbc-text,#f5f7fa);color:var(--sbc-canvas,#0b0c10);border-color:var(--sbc-text,#f5f7fa)}.theme-chip:focus-visible,.polarity-btn:focus-visible{outline:2px solid var(--sbc-border-accent,#fff);outline-offset:1px}.swatch-row{display:inline-flex;align-items:center;gap:2px;flex-shrink:0}.swatch{width:8px;height:8px;border-radius:999px;border:1px solid rgba(128,128,128,.45)}.variant-tag{font-size:.6rem;text-transform:uppercase;letter-spacing:.04em;opacity:.78}@media (forced-colors:active){.theme-chip,.polarity-btn{border:1px solid CanvasText;background:Canvas;color:CanvasText}.theme-chip.active{background:Highlight;color:HighlightText;border-color:Highlight}.swatch{forced-color-adjust:none;border:1px solid CanvasText}}`;

/** Renders the Theme & Polarity section inside `<sbc-layout-inspector>`. */
export const renderThemeInspectorSection = (activeThemeId: string): string => {
  const activeEntry = getThemeCatalogEntry(activeThemeId) ?? THEME_CATALOG[0];
  const polarityLabel = resolveDevToolsCopy(
    activeEntry?.polarity === 'light' ? DEVTOOLS_LABEL_KEY.INSPECTOR_THEME_LIGHT : DEVTOOLS_LABEL_KEY.INSPECTOR_THEME_DARK,
  );

  const chips = THEME_CATALOG.map((entry) => {
    const active = entry.id === activeThemeId;
    const swatches = entry.swatches
      .map((hex) => `<span class="swatch" style="background:${escapeHtml(hex)}"></span>`)
      .join('');
    return `<button type="button" class="theme-chip${active ? ' active' : ''}" role="radio" aria-checked="${active ? 'true' : 'false'}" data-theme-preset="${escapeHtml(entry.id)}" data-polarity="${entry.polarity}" data-variant="${entry.variant}" title="${escapeHtml(entry.label)} (${entry.variant})"><span class="swatch-row" aria-hidden="true">${swatches}</span><span>${escapeHtml(entry.label)}</span><span class="variant-tag">${escapeHtml(entry.variant)}</span></button>`;
  }).join('');

  return `<div class="sec"><div class="sec-head"><span class="sec-label">5. Theme &amp; Polarity (${THEME_CATALOG.length})</span><button type="button" class="polarity-btn" data-action="toggle-polarity" aria-label="${escapeHtml(polarityLabel)}">${escapeHtml(polarityLabel)}</button></div><div class="theme-grid" role="radiogroup" aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_THEME_PRESETS_ARIA))}">${chips}</div></div>`;
};

/** Applies a theme preset by ID (lazy-loading from `@openwebclient/ui-tokens/catalog`) and returns its ID. */
export const selectInspectorTheme = async (themeId: string): Promise<string> => {
  const preset = await loadThemePreset(themeId);
  applyTheme(preset);
  return preset.id;
};

/** Toggles between the active theme's paired dark/light preset and returns the newly applied ID. */
export const toggleInspectorPolarity = async (currentThemeId?: string): Promise<string> => {
  const activeId = currentThemeId ?? getActiveTheme().id;
  const entry = getThemeCatalogEntry(activeId);
  const nextId = entry?.pairedId ?? 'daylight-cinema';
  return selectInspectorTheme(nextId);
};

/** Minimal clickable element contract for theme inspector event binding. */
export interface ThemeInspectorControlLike {
  getAttribute?(name: string): string | null;
  addEventListener?(type: string, fn: (ev: Event) => void): void;
}

/** Minimal ShadowRoot structural contract for D-pad / keyboard navigation and event binding. */
export interface ThemeGridRootLike {
  readonly activeElement?: unknown;
  querySelectorAll(selector: string): ArrayLike<unknown>;
  querySelector?(selector: string): ThemeInspectorControlLike | null;
}

/** Minimal keyboard event contract for D-pad / arrow-key navigation. */
export interface ThemeGridKeyEventLike {
  readonly key?: unknown;
  preventDefault?: () => void;
}

/** Handles Arrow/D-pad keyboard navigation across `.theme-chip` radio buttons. */
export const handleThemeGridKeydown = (ev: ThemeGridKeyEventLike, root: ThemeGridRootLike): void => {
  const key = ev.key;
  if (key !== 'ArrowRight' && key !== 'ArrowDown' && key !== 'ArrowLeft' && key !== 'ArrowUp') return;

  const chips = Array.from(root.querySelectorAll('button[data-theme-preset]'));
  if (chips.length === 0) return;

  const idx = chips.findIndex((c) => c === root.activeElement);
  if (idx < 0) return;

  ev.preventDefault?.();
  const delta = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  const next = chips[(idx + delta + chips.length) % chips.length];
  const focusFn = next ? Reflect.get(next, 'focus') : undefined;
  if (typeof focusFn === 'function') Reflect.apply(focusFn, next, []);
};

/** Binds click and keyboard D-pad listeners for the theme & polarity section in `<sbc-layout-inspector>`. */
export const bindThemeInspectorEvents = (root: ThemeGridRootLike, onApplied: (themeId: string) => void): void => {
  root.querySelector?.('button[data-action="toggle-polarity"]')?.addEventListener?.('click', () => {
    void toggleInspectorPolarity().then(onApplied);
  });
  for (const btn of Array.from(root.querySelectorAll('button[data-theme-preset]'))) {
    if (!btn || typeof btn !== 'object') continue;
    const getAttr = Reflect.get(btn, 'getAttribute');
    const addListener = Reflect.get(btn, 'addEventListener');
    if (typeof addListener === 'function') {
      Reflect.apply(addListener, btn, ['click', () => {
        const themeId = typeof getAttr === 'function' ? String(Reflect.apply(getAttr, btn, ['data-theme-preset']) ?? '') : '';
        if (themeId) void selectInspectorTheme(themeId).then(onApplied);
      }]);
    }
  }
  root.querySelector?.('.theme-grid')?.addEventListener?.('keydown', (ev) => handleThemeGridKeydown(ev, root));
};
