import { OBSIDIAN_SKY_THEME } from '../extraPresets.ts';
import type { ThemeDefinition } from '../types.ts';

/** Obsidian Sky dark broadcast theme preset subpath export. */
export const THEME_PRESET: ThemeDefinition = Object.freeze({
  ...OBSIDIAN_SKY_THEME,
  polarity: 'dark',
  variant: 'broadcast',
});
