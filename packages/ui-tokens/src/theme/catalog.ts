import type { ThemeDefinition, ThemePolarity, ThemePresetId, ThemeStylingVariant } from './types.ts';

/** Lightweight metadata descriptor for lazy-loaded theme catalog entries. */
export interface ThemeCatalogEntry {
  readonly id: ThemePresetId;
  readonly label: string;
  readonly polarity: ThemePolarity;
  readonly variant: ThemeStylingVariant;
  readonly pairedId: ThemePresetId;
  readonly swatches: readonly [string, string, string];
}

/** Lightweight metadata catalog for all 12 built-in dark and light WCAG AA theme presets. */
export const THEME_CATALOG: ReadonlyArray<ThemeCatalogEntry> = Object.freeze([
  Object.freeze({ id: 'midnight-cinema', label: 'Midnight Cinema', polarity: 'dark', variant: 'cinema', pairedId: 'daylight-cinema', swatches: ['#0b0c10', '#14161d', '#e50914'] as const }),
  Object.freeze({ id: 'daylight-cinema', label: 'Daylight Cinema', polarity: 'light', variant: 'cinema', pairedId: 'midnight-cinema', swatches: ['#f8fafc', '#ffffff', '#b91c1c'] as const }),
  Object.freeze({ id: 'solar-anime', label: 'Solar Anime', polarity: 'dark', variant: 'cinema', pairedId: 'sakura-day', swatches: ['#0b0b12', '#161622', '#ff6b00'] as const }),
  Object.freeze({ id: 'sakura-day', label: 'Sakura Day', polarity: 'light', variant: 'cinema', pairedId: 'solar-anime', swatches: ['#fff8f5', '#ffffff', '#c2410c'] as const }),
  Object.freeze({ id: 'golden-wind', label: 'Golden Wind', polarity: 'dark', variant: 'editorial', pairedId: 'paper-editorial', swatches: ['#0c0a09', '#1c1917', '#eab308'] as const }),
  Object.freeze({ id: 'paper-editorial', label: 'Paper Editorial', polarity: 'light', variant: 'editorial', pairedId: 'golden-wind', swatches: ['#faf8f5', '#ffffff', '#9a3412'] as const }),
  Object.freeze({ id: 'obsidian-sky', label: 'Obsidian Sky', polarity: 'dark', variant: 'broadcast', pairedId: 'studio-broadcast', swatches: ['#060911', '#0f172a', '#38bdf8'] as const }),
  Object.freeze({ id: 'studio-broadcast', label: 'Studio Broadcast', polarity: 'light', variant: 'broadcast', pairedId: 'obsidian-sky', swatches: ['#f1f5f9', '#ffffff', '#0369a1'] as const }),
  Object.freeze({ id: 'velvet-noir', label: 'Velvet Noir', polarity: 'dark', variant: 'reading', pairedId: 'warm-sepia', swatches: ['#120f0d', '#1c1714', '#d97706'] as const }),
  Object.freeze({ id: 'warm-sepia', label: 'Warm Sepia', polarity: 'light', variant: 'reading', pairedId: 'velvet-noir', swatches: ['#f5efe6', '#fdfaf5', '#92400e'] as const }),
  Object.freeze({ id: 'high-contrast-dark', label: 'High Contrast Dark', polarity: 'dark', variant: 'high-contrast', pairedId: 'high-contrast-light', swatches: ['#000000', '#0a0a0a', '#ffd400'] as const }),
  Object.freeze({ id: 'high-contrast-light', label: 'High Contrast Light', polarity: 'light', variant: 'high-contrast', pairedId: 'high-contrast-dark', swatches: ['#ffffff', '#ffffff', '#003399'] as const }),
]);

const THEME_LOADERS: Readonly<Record<ThemePresetId, () => Promise<{ readonly THEME_PRESET: ThemeDefinition }>>> = {
  'midnight-cinema': () => import('./themes/midnight-cinema.ts'),
  'daylight-cinema': () => import('./themes/daylight-cinema.ts'),
  'solar-anime': () => import('./themes/solar-anime.ts'),
  'sakura-day': () => import('./themes/sakura-day.ts'),
  'golden-wind': () => import('./themes/golden-wind.ts'),
  'paper-editorial': () => import('./themes/paper-editorial.ts'),
  'obsidian-sky': () => import('./themes/obsidian-sky.ts'),
  'studio-broadcast': () => import('./themes/studio-broadcast.ts'),
  'velvet-noir': () => import('./themes/velvet-noir.ts'),
  'warm-sepia': () => import('./themes/warm-sepia.ts'),
  'high-contrast-dark': () => import('./themes/high-contrast-dark.ts'),
  'high-contrast-light': () => import('./themes/high-contrast-light.ts'),
};

const loadedCache = new Map<string, ThemeDefinition>();

/** Looks up a lightweight catalog descriptor by preset ID. */
export const getThemeCatalogEntry = (id: string): ThemeCatalogEntry | null => {
  return THEME_CATALOG.find((entry) => entry.id === id) ?? null;
};

/** Lazily loads a full `ThemeDefinition` by preset ID, falling back to `midnight-cinema`. */
export const loadThemePreset = async (id: ThemePresetId | string): Promise<ThemeDefinition> => {
  const cached = loadedCache.get(id);
  if (cached) return cached;

  const entry = getThemeCatalogEntry(id);
  const key: ThemePresetId = entry ? entry.id : 'midnight-cinema';
  const mod = await THEME_LOADERS[key]();
  loadedCache.set(key, mod.THEME_PRESET);
  return mod.THEME_PRESET;
};
