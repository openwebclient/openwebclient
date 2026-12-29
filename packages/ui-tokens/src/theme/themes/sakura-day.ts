import { createThemePreset } from '../presetFactory.ts';
import type { ThemeDefinition } from '../types.ts';

export const THEME_PRESET: ThemeDefinition = createThemePreset({
  id: 'sakura-day',
  label: 'Sakura Day',
  description: 'Bright daylight anime theme with burnt-tangerine primary controls.',
  polarity: 'light',
  variant: 'cinema',
  palette: {
    canvas: '#fff8f5',
    canvasGradient: 'linear-gradient(180deg, #fff8f5 0%, #ffede6 100%)',
    surface: '#ffffff',
    surfaceDeep: '#ffede6',
    text: '#18181b',
    textSecondary: '#3f3f46',
    textMuted: '#52525b',
    primary: '#c2410c',
    primaryHover: '#9a3412',
    onPrimary: '#ffffff',
    accent: '#c2410c',
    borderAccent: '#c2410c',
  },
});
