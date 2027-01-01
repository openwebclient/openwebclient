import { THEME_POLARITY, THEME_PRESET_ID, THEME_STYLING_VARIANT } from './themeEnums.ts';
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
  entry(THEME_PRESET_ID.MIDNIGHT_CINEMA, 'Midnight Cinema', THEME_POLARITY.DARK, THEME_STYLING_VARIANT.CINEMA, THEME_PRESET_ID.DAYLIGHT_CINEMA, ['#0b0c10', '#14161d', '#e50914']),
  entry(THEME_PRESET_ID.DAYLIGHT_CINEMA, 'Daylight Cinema', THEME_POLARITY.LIGHT, THEME_STYLING_VARIANT.CINEMA, THEME_PRESET_ID.MIDNIGHT_CINEMA, ['#f8fafc', '#ffffff', '#b91c1c']),
  entry(THEME_PRESET_ID.SOLAR_ANIME, 'Solar Anime', THEME_POLARITY.DARK, THEME_STYLING_VARIANT.CINEMA, THEME_PRESET_ID.SAKURA_DAY, ['#0b0b12', '#161622', '#ff6b00']),
  entry(THEME_PRESET_ID.SAKURA_DAY, 'Sakura Day', THEME_POLARITY.LIGHT, THEME_STYLING_VARIANT.CINEMA, THEME_PRESET_ID.SOLAR_ANIME, ['#fff8f5', '#ffffff', '#c2410c']),
  entry(THEME_PRESET_ID.GOLDEN_WIND, 'Golden Wind', THEME_POLARITY.DARK, THEME_STYLING_VARIANT.EDITORIAL, THEME_PRESET_ID.PAPER_EDITORIAL, ['#0c0a09', '#1c1917', '#eab308']),
  entry(THEME_PRESET_ID.PAPER_EDITORIAL, 'Paper Editorial', THEME_POLARITY.LIGHT, THEME_STYLING_VARIANT.EDITORIAL, THEME_PRESET_ID.GOLDEN_WIND, ['#faf8f5', '#ffffff', '#9a3412']),
  entry(THEME_PRESET_ID.OBSIDIAN_SKY, 'Obsidian Sky', THEME_POLARITY.DARK, THEME_STYLING_VARIANT.BROADCAST, THEME_PRESET_ID.STUDIO_BROADCAST, ['#060911', '#0f172a', '#38bdf8']),
  entry(THEME_PRESET_ID.STUDIO_BROADCAST, 'Studio Broadcast', THEME_POLARITY.LIGHT, THEME_STYLING_VARIANT.BROADCAST, THEME_PRESET_ID.OBSIDIAN_SKY, ['#f1f5f9', '#ffffff', '#0369a1']),
  entry(THEME_PRESET_ID.VELVET_NOIR, 'Velvet Noir', THEME_POLARITY.DARK, THEME_STYLING_VARIANT.READING, THEME_PRESET_ID.WARM_SEPIA, ['#120f0d', '#1c1714', '#d97706']),
  entry(THEME_PRESET_ID.WARM_SEPIA, 'Warm Sepia', THEME_POLARITY.LIGHT, THEME_STYLING_VARIANT.READING, THEME_PRESET_ID.VELVET_NOIR, ['#f5efe6', '#fdfaf5', '#92400e']),
  entry(THEME_PRESET_ID.HIGH_CONTRAST_DARK, 'High Contrast Dark', THEME_POLARITY.DARK, THEME_STYLING_VARIANT.HIGH_CONTRAST, THEME_PRESET_ID.HIGH_CONTRAST_LIGHT, ['#000000', '#0a0a0a', '#ffd400']),
  entry(THEME_PRESET_ID.HIGH_CONTRAST_LIGHT, 'High Contrast Light', THEME_POLARITY.LIGHT, THEME_STYLING_VARIANT.HIGH_CONTRAST, THEME_PRESET_ID.HIGH_CONTRAST_DARK, ['#ffffff', '#ffffff', '#003399']),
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
