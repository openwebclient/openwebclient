import { createThemePreset } from '../presetFactory.ts';
import type { ThemeDefinition } from '../types.ts';

export const THEME_PRESET: ThemeDefinition = createThemePreset({
  id: 'studio-broadcast',
  label: 'Studio Broadcast',
  description: 'Clean studio light-slate broadcast palette with cobalt accents.',
  polarity: 'light',
  variant: 'broadcast',
  palette: {
    canvas: '#f1f5f9',
    canvasGradient: 'linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%)',
    surface: '#ffffff',
    surfaceDeep: '#e2e8f0',
    primary: '#0369a1',
    primaryHover: '#075985',
    onPrimary: '#ffffff',
    accent: '#0369a1',
    borderAccent: '#0369a1',
  },
  brand: { accentMotif: 'minimal' },
});
