import { createThemePreset } from '../presetFactory.ts';
import type { ThemeDefinition } from '../types.ts';

export const THEME_PRESET: ThemeDefinition = createThemePreset({
  id: 'high-contrast-light',
  label: 'High Contrast Light',
  description: 'Pure white high-contrast light mode for maximum legibility.',
  polarity: 'light',
  variant: 'high-contrast',
  palette: {
    canvas: '#ffffff',
    canvasGradient: 'none',
    surface: '#ffffff',
    surfaceDeep: '#f3f4f6',
    surfaceAlt: '#f3f4f6',
    border: '#111827',
    borderStrong: '#000000',
    borderAccent: '#003399',
    text: '#000000',
    textSecondary: '#111827',
    textMuted: '#1f2937',
    primary: '#003399',
    primaryHover: '#002266',
    onPrimary: '#ffffff',
    accent: '#003399',
  },
  brand: { accentMotif: 'minimal' },
});
