import { MIDNIGHT_CINEMA_THEME } from './presets.ts';
import { THEME_POLARITY } from './themeEnums.ts';
import type {
  ThemeBrand,
  ThemeDefinition,
  ThemePalette,
  ThemePolarity,
  ThemePresetId,
  ThemeStylingVariant,
} from './types.ts';

/** Compact input contract for building a lazy-loaded theme preset over the base palette. */
export interface ThemePresetSpec {
  readonly id: ThemePresetId;
  readonly label: string;
  readonly description: string;
  readonly polarity: ThemePolarity;
  readonly variant: ThemeStylingVariant;
  readonly palette: Partial<ThemePalette>;
  readonly brand?: Partial<ThemeBrand>;
}

const LIGHT_BASE_PALETTE: Partial<ThemePalette> = Object.freeze({
  canvas: '#f8fafc',
  canvasGradient: 'linear-gradient(180deg, #f8fafc 0%, #eef2f6 100%)',
  surface: '#ffffff',
  surfaceDeep: '#f1f5f9',
  surfaceAlt: '#f1f5f9',
  surfaceElevated: '#e2e8f0',
  surfaceGlass: 'rgba(255, 255, 255, 0.88)',
  border: 'rgba(15, 23, 42, 0.14)',
  borderStrong: 'rgba(15, 23, 42, 0.28)',
  borderAccent: '#0f172a',
  text: '#0f172a',
  textSecondary: '#334155',
  textMuted: '#475569',
  onPrimary: '#ffffff',
  secondary: '#1e293b',
  highlight: '#0f172a',
  danger: '#b91c1c',
  warn: '#b45309',
  success: '#15803d',
  focusGlow: '0 0 0 2px #0f172a, 0 0 0 4px rgba(15, 23, 42, 0.24)',
});

/** Builds an immutable `ThemeDefinition` by merging compact polarity defaults and overrides. */
export const createThemePreset = (spec: ThemePresetSpec): ThemeDefinition => {
  const polarityDefaults = spec.polarity === THEME_POLARITY.LIGHT ? LIGHT_BASE_PALETTE : {};
  return Object.freeze({
    ...MIDNIGHT_CINEMA_THEME,
    id: spec.id,
    label: spec.label,
    description: spec.description,
    polarity: spec.polarity,
    variant: spec.variant,
    palette: Object.freeze({ ...MIDNIGHT_CINEMA_THEME.palette, ...polarityDefaults, ...spec.palette }),
    brand: Object.freeze({ ...MIDNIGHT_CINEMA_THEME.brand, ...spec.brand }),
  });
};
