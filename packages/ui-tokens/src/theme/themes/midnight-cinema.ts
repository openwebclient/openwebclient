import { MIDNIGHT_CINEMA_THEME } from '../presets.ts';
import type { ThemeDefinition } from '../types.ts';

/** Midnight Cinema dark theme preset subpath export. */
export const THEME_PRESET: ThemeDefinition = Object.freeze({
  ...MIDNIGHT_CINEMA_THEME,
  polarity: 'dark',
  variant: 'cinema',
});
