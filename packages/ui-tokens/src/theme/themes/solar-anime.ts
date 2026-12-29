import { SOLAR_ANIME_THEME } from '../extraPresets.ts';
import type { ThemeDefinition } from '../types.ts';

/** Solar Anime dark theme preset subpath export. */
export const THEME_PRESET: ThemeDefinition = Object.freeze({
  ...SOLAR_ANIME_THEME,
  polarity: 'dark',
  variant: 'cinema',
});
