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

const entry = (
  id: ThemePresetId, label: string, polarity: ThemePolarity, variant: ThemeStylingVariant, pairedId: ThemePresetId, swatches: readonly [string, string, string],
): ThemeCatalogEntry => Object.freeze({ id, label, polarity, variant, pairedId, swatches });

/** Lightweight metadata catalog for all 12 built-in dark and light WCAG AA theme presets. */
export const THEME_CATALOG: ReadonlyArray<ThemeCatalogEntry> = Object.freeze([
  entry('midnight-cinema', 'Midnight Cinema', 'dark', 'cinema', 'daylight-cinema', ['#0b0c10', '#14161d', '#e50914']),
  entry('daylight-cinema', 'Daylight Cinema', 'light', 'cinema', 'midnight-cinema', ['#f8fafc', '#ffffff', '#b91c1c']),
  entry('solar-anime', 'Solar Anime', 'dark', 'cinema', 'sakura-day', ['#0b0b12', '#161622', '#ff6b00']),
  entry('sakura-day', 'Sakura Day', 'light', 'cinema', 'solar-anime', ['#fff8f5', '#ffffff', '#c2410c']),
  entry('golden-wind', 'Golden Wind', 'dark', 'editorial', 'paper-editorial', ['#0c0a09', '#1c1917', '#eab308']),
  entry('paper-editorial', 'Paper Editorial', 'light', 'editorial', 'golden-wind', ['#faf8f5', '#ffffff', '#9a3412']),
  entry('obsidian-sky', 'Obsidian Sky', 'dark', 'broadcast', 'studio-broadcast', ['#060911', '#0f172a', '#38bdf8']),
  entry('studio-broadcast', 'Studio Broadcast', 'light', 'broadcast', 'obsidian-sky', ['#f1f5f9', '#ffffff', '#0369a1']),
  entry('velvet-noir', 'Velvet Noir', 'dark', 'reading', 'warm-sepia', ['#120f0d', '#1c1714', '#d97706']),
  entry('warm-sepia', 'Warm Sepia', 'light', 'reading', 'velvet-noir', ['#f5efe6', '#fdfaf5', '#92400e']),
  entry('high-contrast-dark', 'High Contrast Dark', 'dark', 'high-contrast', 'high-contrast-light', ['#000000', '#0a0a0a', '#ffd400']),
  entry('high-contrast-light', 'High Contrast Light', 'light', 'high-contrast', 'high-contrast-dark', ['#ffffff', '#ffffff', '#003399']),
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
