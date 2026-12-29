import { createThemePreset } from '../presetFactory.ts';
import type { ThemeDefinition } from '../types.ts';

export const THEME_PRESET: ThemeDefinition = createThemePreset({
  id: 'high-contrast-dark',
  label: 'High Contrast Dark',
  description: 'Pure black high-contrast dark mode for maximum legibility.',
  polarity: 'dark',
  variant: 'high-contrast',
  palette: {
    canvas: '#000000',
    canvasGradient: 'none',
    surface: '#0a0a0a',
    surfaceDeep: '#000000',
    surfaceAlt: '#141414',
    surfaceElevated: '#1f1f1f',
    surfaceGlass: 'rgba(0, 0, 0, 0.94)',
    border: 'rgba(255, 255, 255, 0.35)',
    borderStrong: '#ffffff',
    borderAccent: '#ffd400',
    text: '#ffffff',
    textSecondary: '#f1f5f9',
    textMuted: '#cbd5e1',
    primary: '#ffd400',
    primaryHover: '#ffe44d',
    onPrimary: '#000000',
    accent: '#ffd400',
  },
  brand: { accentMotif: 'minimal' },
});
