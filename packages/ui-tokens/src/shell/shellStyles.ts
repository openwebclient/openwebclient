import { SBC_SHELL_BASE_CSS } from '../styles/sharedPrimitives.ts';
import { SBC_LIGHT_THEME_CSS } from '../theme/displayTheme.ts';
import { SBC_DESIGN_TOKENS } from '../tokens.ts';

/** Canonical token references for cinema shell layout, scrollbars, focus glow, and safe-area insets. */
export const SBC_SHELL_TOKENS = Object.freeze({
  canvas: `var(--sbc-canvas, ${SBC_DESIGN_TOKENS.canvas})`,
  canvasGradient: `var(--sbc-canvas-gradient, ${SBC_DESIGN_TOKENS.canvasGradient})`,
  surface: `var(--sbc-surface, ${SBC_DESIGN_TOKENS.surface})`,
  surfaceDeep: `var(--sbc-surface-deep, ${SBC_DESIGN_TOKENS.surfaceDeep})`,
  text: `var(--sbc-text, ${SBC_DESIGN_TOKENS.text})`,
  textSecondary: `var(--sbc-text-secondary, ${SBC_DESIGN_TOKENS.textSecondary})`,
  textMuted: `var(--sbc-text-muted, ${SBC_DESIGN_TOKENS.textMuted})`,
  focusGlow: `var(--sbc-focus-glow, ${SBC_DESIGN_TOKENS.focusGlow})`,
  specularTop: `var(--sbc-specular-top, ${SBC_DESIGN_TOKENS.specularTop})`,
  safeAreaInset: 'var(--sbc-safe-area-inset, 0px)',
  scrollbarThumb: 'var(--sbc-scrollbar-thumb, color-mix(in srgb, currentColor 20%, transparent))',
});

/**
 * Light-mode surface isolation for dark cinema viewports (`<sbc-video-player>`, `<sbc-hero>`)
 * so video playback and full-bleed hero overlays remain high-contrast in light polarity.
 */
export const SBC_DARK_VIEWPORT_ISOLATION_CSS = [
  `:root[data-theme="light"] sbc-video-player{--sbc-text:#f5f7fa;--sbc-text-secondary:#cbd2dc;--sbc-text-muted:#94a3b8;--sbc-surface:#14161d;--sbc-surface-deep:#040508;--sbc-border:color-mix(in srgb,#ffffff 14%,transparent);--sbc-border-accent:#ffffff;--sbc-focus-ring:#ffffff;--sbc-focus-glow:0 0 0 2px color-mix(in srgb,#ffffff 90%,transparent)}`,
  `:root[data-theme="light"] sbc-hero{--sbc-text:#f5f7fa;--sbc-text-secondary:#e2e8f0;--sbc-border-accent:#ffffff}`,
].join('\n');

/**
 * Unified dark/light cinema base shell CSS:
 * - box-sizing reset, font smoothing, scrollbar styling, text-wrap balance/pretty
 * - `SBC_LIGHT_THEME_CSS` + `SBC_DARK_VIEWPORT_ISOLATION_CSS`
 * - `SBC_SHELL_BASE_CSS` (`:not(:defined)`, boot reveal, panel headers, empty cards)
 * - safe-area inset rules, reduced-motion, forced-colors, and `.sbc-sr-only` zero-layout-shift utility
 */
export const SBC_CINEMA_SHELL_CSS = [
  `*,*::before,*::after{box-sizing:border-box}`,
  `:root{color-scheme:dark;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility;scrollbar-width:thin;scrollbar-color:${SBC_SHELL_TOKENS.scrollbarThumb} transparent}`,
  SBC_LIGHT_THEME_CSS,
  SBC_DARK_VIEWPORT_ISOLATION_CSS,
  `html{font-size:16px;line-height:normal}`,
  `body{margin:0;background:${SBC_SHELL_TOKENS.canvas};background-image:${SBC_SHELL_TOKENS.canvasGradient};color:${SBC_SHELL_TOKENS.text};font-family:${SBC_DESIGN_TOKENS.fontSans};overflow-x:clip}`,
  `h1,h2,h3{text-wrap:balance}`,
  `p{text-wrap:pretty}`,
  `:focus:not(:focus-visible){outline:none}`,
  `@media (forced-colors:active){:focus-visible{outline:2px solid Highlight;outline-offset:2px}}`,
  `@media (prefers-reduced-motion:reduce){:root{--sbc-duration-fast:0ms!important;--sbc-duration-base:0ms!important;--sbc-duration-slow:0ms!important}*:not([data-boot-shell]),*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}`,
  `.sbc-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}`,
  `.sbc-action-feedback{padding:0 2.25rem;font-size:.8rem;font-weight:600;color:${SBC_SHELL_TOKENS.textSecondary}}`,
  `.sbc-action-feedback:empty{display:none}`,
  `.sbc-action-feedback[data-state="pending"]{color:${SBC_SHELL_TOKENS.text}}`,
  `.sbc-action-feedback[data-state="error"]{color:var(--sbc-danger-text,#fca5a5)}`,
  `html[data-ui-mode="tv"] body{font-size:1.12rem}`,
  `html[data-ui-mode="tv"] :focus-visible{outline:2px solid var(--sbc-border-accent,#ffffff);outline-offset:3px}`,
  SBC_SHELL_BASE_CSS,
].join('\n');

/** Builds the cinema shell stylesheet string, optionally appending consumer CSS rules. */
export const buildCinemaShellStylesheet = (extraCss?: string): string =>
  extraCss && extraCss.trim().length > 0 ? `${SBC_CINEMA_SHELL_CSS}\n${extraCss}` : SBC_CINEMA_SHELL_CSS;
