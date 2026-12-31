import { SBC_DATA_ATTRS } from '../constants.ts';
import {
  applyDisplayTheme,
  LIGHT_THEME_CSS_VARIABLES,
  type DisplayThemeRuntimeOptions,
  type SbcThemeMode,
} from './displayTheme.ts';
import { DEFAULT_THEME_ID, MIDNIGHT_CINEMA_THEME, THEME_PRESETS } from './presets.ts';
import { buildThemeStyleSheet, injectThemeStyleSheet, themeToCssVariables } from './themeCss.ts';
import { isThemePolarity, THEME_POLARITY } from './themeEnums.ts';
import type {
  ThemeChangeListener,
  ThemeDefinition,
  ThemeOverrides,
  ThemePresetId,
  ThemeTargetElementLike,
} from './types.ts';

export { themeToCssVariables } from './themeCss.ts';

const listeners = new Set<ThemeChangeListener>();
let activeTheme: ThemeDefinition = MIDNIGHT_CINEMA_THEME;

const isPresetId = (value: string): value is ThemePresetId => {
  return Object.prototype.hasOwnProperty.call(THEME_PRESETS, value);
};

/** Composes an immutable theme by merging granular slice overrides onto a base theme. */
export const composeTheme = (
  base: ThemeDefinition,
  overrides: ThemeOverrides = {},
): ThemeDefinition => {
  return Object.freeze({
    id: overrides.id ?? base.id,
    label: overrides.label ?? base.label,
    description: overrides.description ?? base.description,
    palette: Object.freeze({ ...base.palette, ...overrides.palette }),
    typography: Object.freeze({ ...base.typography, ...overrides.typography }),
    shape: Object.freeze({ ...base.shape, ...overrides.shape }),
    motion: Object.freeze({ ...base.motion, ...overrides.motion }),
    brand: Object.freeze({ ...base.brand, ...overrides.brand }),
  });
};

/** Resolves a built-in preset ID or full theme object plus optional granular overrides. */
export const resolveTheme = (
  themeOrId: ThemePresetId | ThemeDefinition | string = DEFAULT_THEME_ID,
  overrides?: ThemeOverrides,
): ThemeDefinition => {
  const base =
    typeof themeOrId === 'string'
      ? (isPresetId(themeOrId) ? (THEME_PRESETS[themeOrId] ?? MIDNIGHT_CINEMA_THEME) : MIDNIGHT_CINEMA_THEME)
      : themeOrId;

  return overrides ? composeTheme(base, overrides) : base;
};

/** Renders a complete CSS stylesheet block (`:root` variables + motion keyframes + reduced-motion guard). */
export const renderThemeStyleSheet = (theme: ThemeDefinition = activeTheme): string => {
  return buildThemeStyleSheet(theme);
};

const isDisplayOptions = (value: unknown): value is DisplayThemeRuntimeOptions => {
  return Boolean(value && typeof value === 'object');
};

const isTargetElement = (value: unknown): value is ThemeTargetElementLike => {
  return Boolean(value && typeof value === 'object');
};

/** Applies a `'dark' | 'light'` display theme or a brand theme preset to `:root`. */
export function applyTheme(
  theme: SbcThemeMode,
  storageKey?: string,
  options?: DisplayThemeRuntimeOptions,
): SbcThemeMode;
export function applyTheme(
  themeOrId?: ThemePresetId | ThemeDefinition | string,
  overrides?: ThemeOverrides,
  targetRoot?: ThemeTargetElementLike | null,
): ThemeDefinition;
export function applyTheme(
  themeOrId: SbcThemeMode | ThemePresetId | ThemeDefinition | string = DEFAULT_THEME_ID,
  overridesOrStorageKey?: ThemeOverrides | string,
  targetRootOrOptions?: ThemeTargetElementLike | DisplayThemeRuntimeOptions | null,
): SbcThemeMode | ThemeDefinition {
  if (isThemePolarity(themeOrId)) {
    const key = typeof overridesOrStorageKey === 'string' ? overridesOrStorageKey : undefined;
    const opts = isDisplayOptions(targetRootOrOptions) ? targetRootOrOptions : undefined;
    return applyDisplayTheme(themeOrId, key, opts);
  }

  const overrides = typeof overridesOrStorageKey === 'object' ? overridesOrStorageKey : undefined;
  const targetRoot = targetRootOrOptions === null ? null : (isTargetElement(targetRootOrOptions) ? targetRootOrOptions : undefined);
  const resolved = resolveTheme(themeOrId, overrides);
  activeTheme = resolved;

  const root =
    targetRoot !== undefined
      ? targetRoot
      : (typeof document !== 'undefined' ? document.documentElement : null);

  if (root) {
    const presetPolarity = resolved.polarity;
    const isLight = presetPolarity
      ? presetPolarity === THEME_POLARITY.LIGHT
      : root.getAttribute?.(SBC_DATA_ATTRS.THEME) === THEME_POLARITY.LIGHT;
    if (presetPolarity) {
      root.setAttribute?.(SBC_DATA_ATTRS.THEME, presetPolarity);
      root.style?.setProperty?.('color-scheme', presetPolarity);
    }

    const baseVars = themeToCssVariables(resolved);
    const effectiveVars = isLight && presetPolarity !== THEME_POLARITY.LIGHT ? { ...baseVars, ...LIGHT_THEME_CSS_VARIABLES } : baseVars;
    for (const [key, value] of Object.entries(effectiveVars)) root.style?.setProperty?.(key, value);

    root.setAttribute?.(SBC_DATA_ATTRS.BRAND_THEME, resolved.id);
    root.setAttribute?.(SBC_DATA_ATTRS.BRAND_MOTIF, resolved.brand.accentMotif);
    const doc = root.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
    injectThemeStyleSheet(doc, renderThemeStyleSheet(resolved));
  }
  for (const listener of listeners) listener(resolved);
  return resolved;
}

/** Returns the currently active `ThemeDefinition`. */
export const getActiveTheme = (): ThemeDefinition => activeTheme;

/** Lists all built-in theme presets in display order for theme-picker controls. */
export const listThemePresets = (): ReadonlyArray<ThemeDefinition> => Object.freeze(Object.values(THEME_PRESETS));

/** Subscribes to live runtime theme or brand updates and returns an unsubscribe handle. */
export const subscribeTheme = (listener: ThemeChangeListener): () => void => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Resets active theme state and subscribers for deterministic unit tests. */
export const resetThemeManager = (): void => {
  listeners.clear();
  activeTheme = MIDNIGHT_CINEMA_THEME;
};
