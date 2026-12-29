import { OBSIDIAN_SKY_THEME, SOLAR_ANIME_THEME } from './extraPresets.ts';
import { GOLDEN_WIND_THEME } from './goldenWindPreset.ts';
import type { ThemeDefinition, ThemePresetId } from './types.ts';

/** Prestige neutral near-black cinema theme with hairline inner rims and a restrained crimson accent. */
export const MIDNIGHT_CINEMA_THEME: ThemeDefinition = Object.freeze({
  ...GOLDEN_WIND_THEME,
  id: 'midnight-cinema',
  label: 'Midnight Cinema',
  description: 'Neutral near-black theater canvas with hairline inner rims and a single restrained crimson accent.',
  palette: Object.freeze({
    ...GOLDEN_WIND_THEME.palette,
    canvas: '#0b0c10',
    canvasGradient:
      'radial-gradient(ellipse 80% 42% at 50% -10%, rgba(229, 9, 20, 0.11), transparent 64%), linear-gradient(180deg, #0b0c10 0%, #0e1017 100%)',
    surface: '#14161d',
    surfaceDeep: '#08090d',
    surfaceAlt: '#1b1e28',
    surfaceElevated: '#232734',
    surfaceGlass: 'rgba(11, 12, 16, 0.8)',
    border: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
    borderAccent: '#ffffff',
    text: '#f5f7fa',
    textSecondary: '#cbd2dc',
    textMuted: '#8b93a4',
    primary: '#e50914',
    primaryHover: '#ff2330',
    onPrimary: '#ffffff',
    secondary: '#f5f7fa',
    accent: '#e50914',
    accentSoft: '#fda4af',
    highlight: '#e2e8f0',
    ctaGradient: 'linear-gradient(180deg, #e50914 0%, #c80710 100%)',
    heroGradient:
      'radial-gradient(circle at 76% 24%, rgba(229, 9, 20, 0.22), transparent 52%), linear-gradient(125deg, #0b0c10 0%, #141722 55%, #1d151b 100%)',
    brandBadgeGradient: 'linear-gradient(135deg, #e50914 0%, #b91c1c 100%)',
    focusGlow: '0 0 0 2px rgba(255, 255, 255, 0.92), 0 0 18px rgba(255, 255, 255, 0.18)',
    cardArtworkGradients: Object.freeze([
      'linear-gradient(135deg, #131620 0%, #242b3d 55%, #341a22 100%)',
      'linear-gradient(135deg, #10151c 0%, #1c2838 55%, #27374d 100%)',
      'linear-gradient(135deg, #18141c 0%, #2b2135 55%, #3a232b 100%)',
      'linear-gradient(135deg, #121716 0%, #1d2d29 55%, #2c3e35 100%)',
      'linear-gradient(135deg, #1b1714 0%, #332920 55%, #473222 100%)',
      'linear-gradient(135deg, #13141c 0%, #202334 55%, #2c2d42 100%)',
    ]),
  }),
  typography: Object.freeze({
    fontDisplay: '"SF Pro Display", "Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    fontSans: '"SF Pro Text", "Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    fontMono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    displayWeight: '800',
    displayTracking: '-0.03em',
    eyebrowTracking: '0.12em',
  }),
  shape: Object.freeze({
    radiusSm: '6px',
    radiusMd: '10px',
    radiusLg: '14px',
    radiusPill: '999px',
    borderWidth: '1px',
    cardShadow: '0 10px 28px rgba(0, 0, 0, 0.52)',
    cardHoverShadow: '0 20px 44px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.18)',
    heroShadow: '0 24px 64px rgba(0, 0, 0, 0.72)',
  }),
  motion: Object.freeze({
    durationFast: '140ms',
    durationBase: '220ms',
    durationSlow: '380ms',
    easeSpring: 'cubic-bezier(0.22, 1, 0.36, 1)',
    easeDramatic: 'cubic-bezier(0.16, 1, 0.3, 1)',
    hoverLiftPx: '-4px',
    hoverScale: '1.05',
  }),
  brand: Object.freeze({
    appName: 'OpenClient',
    tagline: 'Cinema',
    badgeText: 'FEATURED',
    logoMark: 'OC',
    playCtaLabel: 'Play',
    accentMotif: 'cinema-glow',
  }),
});

/** Default active preset identifier applied across OpenClient browser and TV apps. */
export const DEFAULT_THEME_ID: ThemePresetId = 'midnight-cinema';

/** Immutable lookup registry mapping core synchronous preset identifiers to theme definitions. */
export const THEME_PRESETS: Readonly<Record<string, ThemeDefinition>> = Object.freeze({
  'midnight-cinema': MIDNIGHT_CINEMA_THEME,
  'solar-anime': SOLAR_ANIME_THEME,
  'golden-wind': GOLDEN_WIND_THEME,
  'obsidian-sky': OBSIDIAN_SKY_THEME,
});

export { GOLDEN_WIND_THEME, OBSIDIAN_SKY_THEME, SOLAR_ANIME_THEME };
