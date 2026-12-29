import { GOLDEN_WIND_THEME } from '../goldenWindPreset.ts';
import type { ThemeDefinition } from '../types.ts';

/** Golden Wind dark editorial theme preset subpath export. */
export const THEME_PRESET: ThemeDefinition = Object.freeze({
  ...GOLDEN_WIND_THEME,
  polarity: 'dark',
  variant: 'editorial',
});
