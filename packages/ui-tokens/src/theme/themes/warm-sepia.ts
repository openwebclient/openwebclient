import { createThemePreset } from '../presetFactory.ts';
import type { ThemeDefinition } from '../types.ts';

export const THEME_PRESET: ThemeDefinition = createThemePreset({
  id: 'warm-sepia',
  label: 'Warm Sepia',
  description: 'Low-glare warm sepia reading theme for long-form books and comics.',
  polarity: 'light',
  variant: 'reading',
  palette: {
    canvas: '#f5efe6',
    canvasGradient: 'linear-gradient(180deg, #f5efe6 0%, #ebe1d3 100%)',
    surface: '#fdfaf5',
    surfaceDeep: '#ebe1d3',
    surfaceAlt: '#efe6d8',
    text: '#292524',
    textSecondary: '#44403c',
    textMuted: '#57534e',
    primary: '#92400e',
    primaryHover: '#78350f',
    onPrimary: '#ffffff',
    accent: '#92400e',
    borderAccent: '#92400e',
  },
  brand: { accentMotif: 'minimal' },
});
