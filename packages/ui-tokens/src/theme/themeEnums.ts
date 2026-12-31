/** Canonical surface polarity modes for theme presets. */
export const THEME_POLARITY = /*#__PURE__*/ Object.freeze({
  DARK: 'dark',
  LIGHT: 'light',
} as const);

/** Surface polarity mode for a theme preset. */
export type ThemePolarity = (typeof THEME_POLARITY)[keyof typeof THEME_POLARITY];

const THEME_POLARITIES: ReadonlySet<string> = new Set(Object.values(THEME_POLARITY));

/** Runtime type guard verifying whether a value is a canonical `ThemePolarity`. */
export const isThemePolarity = (value: unknown): value is ThemePolarity =>
  typeof value === 'string' && THEME_POLARITIES.has(value);

/** Canonical styling variant metadata values for theme presets. */
export const THEME_STYLING_VARIANT = /*#__PURE__*/ Object.freeze({
  CINEMA: 'cinema',
  EDITORIAL: 'editorial',
  BROADCAST: 'broadcast',
  READING: 'reading',
  HIGH_CONTRAST: 'high-contrast',
} as const);

/** Styling variant metadata classifying a theme preset's visual tone. */
export type ThemeStylingVariant = (typeof THEME_STYLING_VARIANT)[keyof typeof THEME_STYLING_VARIANT];

const THEME_STYLING_VARIANTS: ReadonlySet<string> = new Set(Object.values(THEME_STYLING_VARIANT));

/** Runtime type guard verifying whether a value is a canonical `ThemeStylingVariant`. */
export const isThemeStylingVariant = (value: unknown): value is ThemeStylingVariant =>
  typeof value === 'string' && THEME_STYLING_VARIANTS.has(value);

/** Canonical built-in theme preset identifiers supported by the granular styling layer. */
export const THEME_PRESET_ID = /*#__PURE__*/ Object.freeze({
  GOLDEN_WIND: 'golden-wind',
  SOLAR_ANIME: 'solar-anime',
  MIDNIGHT_CINEMA: 'midnight-cinema',
  OBSIDIAN_SKY: 'obsidian-sky',
  VELVET_NOIR: 'velvet-noir',
  HIGH_CONTRAST_DARK: 'high-contrast-dark',
  DAYLIGHT_CINEMA: 'daylight-cinema',
  PAPER_EDITORIAL: 'paper-editorial',
  STUDIO_BROADCAST: 'studio-broadcast',
  WARM_SEPIA: 'warm-sepia',
  SAKURA_DAY: 'sakura-day',
  HIGH_CONTRAST_LIGHT: 'high-contrast-light',
} as const);

/** Built-in theme preset identifiers supported by the granular styling layer. */
export type ThemePresetId = (typeof THEME_PRESET_ID)[keyof typeof THEME_PRESET_ID];

const THEME_PRESET_IDS: ReadonlySet<string> = new Set(Object.values(THEME_PRESET_ID));

/** Runtime type guard verifying whether a value is a canonical `ThemePresetId`. */
export const isThemePresetId = (value: unknown): value is ThemePresetId =>
  typeof value === 'string' && THEME_PRESET_IDS.has(value);

/** Canonical visual motif styles governing decorative accents and surface sheen. */
export const BRAND_ACCENT_MOTIF = /*#__PURE__*/ Object.freeze({
  BAROQUE_GOLD: 'baroque-gold',
  CINEMA_GLOW: 'cinema-glow',
  MINIMAL: 'minimal',
} as const);

/** Visual motif style governing subtle decorative accents and surface sheen. */
export type BrandAccentMotif = (typeof BRAND_ACCENT_MOTIF)[keyof typeof BRAND_ACCENT_MOTIF];

const BRAND_ACCENT_MOTIFS: ReadonlySet<string> = new Set(Object.values(BRAND_ACCENT_MOTIF));

/** Runtime type guard verifying whether a value is a canonical `BrandAccentMotif`. */
export const isBrandAccentMotif = (value: unknown): value is BrandAccentMotif =>
  typeof value === 'string' && BRAND_ACCENT_MOTIFS.has(value);
