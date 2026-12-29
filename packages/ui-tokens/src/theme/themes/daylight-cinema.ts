import { createThemePreset } from '../presetFactory.ts';
import type { ThemeDefinition } from '../types.ts';

export const THEME_PRESET: ThemeDefinition = createThemePreset({
  id: 'daylight-cinema',
  label: 'Daylight Cinema',
  description: 'Crisp daylight theater canvas with deep crimson primary actions.',
  polarity: 'light',
  variant: 'cinema',
  palette: {
    primary: '#b91c1c',
    primaryHover: '#991b1b',
    onPrimary: '#ffffff',
    accent: '#b91c1c',
    borderAccent: '#b91c1c',
    ctaGradient: 'linear-gradient(180deg, #b91c1c 0%, #991b1b 100%)',
  },
});
