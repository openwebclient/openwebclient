import { createThemePreset } from '../presetFactory.ts';
import type { ThemeDefinition } from '../types.ts';

export const THEME_PRESET: ThemeDefinition = createThemePreset({
  id: 'paper-editorial',
  label: 'Paper Editorial',
  description: 'Warm archival paper surface with burnished bronze accents.',
  polarity: 'light',
  variant: 'editorial',
  palette: {
    canvas: '#faf8f5',
    canvasGradient: 'linear-gradient(180deg, #faf8f5 0%, #f2ede4 100%)',
    surface: '#ffffff',
    surfaceDeep: '#f2ede4',
    text: '#1c1917',
    textSecondary: '#44403c',
    textMuted: '#57534e',
    primary: '#9a3412',
    primaryHover: '#7c2d12',
    onPrimary: '#ffffff',
    accent: '#9a3412',
    borderAccent: '#9a3412',
  },
  brand: { accentMotif: 'baroque-gold' },
});
