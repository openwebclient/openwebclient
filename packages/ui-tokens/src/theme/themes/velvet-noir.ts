import { createThemePreset } from '../presetFactory.ts';
import type { ThemeDefinition } from '../types.ts';

export const THEME_PRESET: ThemeDefinition = createThemePreset({
  id: 'velvet-noir',
  label: 'Velvet Noir',
  description: 'Warm espresso dark reading canvas with amber accents.',
  polarity: 'dark',
  variant: 'reading',
  palette: {
    canvas: '#120f0d',
    canvasGradient: 'linear-gradient(180deg, #120f0d 0%, #1c1714 100%)',
    surface: '#1c1714',
    surfaceDeep: '#0d0a09',
    surfaceAlt: '#261f1b',
    surfaceElevated: '#302722',
    surfaceGlass: 'rgba(18, 15, 13, 0.86)',
    text: '#faf5ef',
    textSecondary: '#e2d7ca',
    textMuted: '#b5a695',
    primary: '#d97706',
    primaryHover: '#f59e0b',
    onPrimary: '#120f0d',
    accent: '#d97706',
    borderAccent: '#f59e0b',
  },
});
