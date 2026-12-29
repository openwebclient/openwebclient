import { SBC_DESIGN_TOKENS } from '../tokens.ts';

/** Canonical UI timing constants, storage keys, attribute names, and shared CSS keyframes across OpenClient SPAs. */
export const SBC_UI_CONSTANTS = Object.freeze({
  BOOT_SHELL_DELAY_MS: 180,
  TOAST_AUTO_DISMISS_MS: 5000,
  MIN_HIT_TARGET_PX: 40,
  HOVER_INTENT_OPEN_MS: 220,
  HOVER_INTENT_CLOSE_MS: 140,
  KEYFRAME_LIVE_PULSE: '@keyframes livePulse{0%,100%{opacity:1}50%{opacity:.35}}',
  STORAGE_KEYS: Object.freeze({
    DISPLAY_THEME: 'openclient-theme',
    BRAND_THEME: 'sbc-brand-theme',
    PLAYER_PREFERENCES: 'sbc-player-preferences',
    GUIDED_TOUR_PREFIX: 'openclient.guidedTourDismissed.v1',
  }),
  DATA_ATTRS: Object.freeze({
    THEME: 'data-theme',
    BRAND_THEME: 'data-sbc-theme',
    LAYOUT_MODE: 'data-layout-mode',
    NAV_CHROME: 'data-nav-chrome',
    DENSITY: 'data-density',
    HERO_DENSITY: 'data-hero-density',
    LAYOUT_STRICT: 'data-layout-strict',
    LAYOUT_OVERRIDE: 'data-layout-override',
    DOGFOOD_PREVIEW: 'data-dogfood-preview',
    BOOT_SHELL: 'data-boot-shell',
  }),
});

/** Reusable token-driven Shadow DOM utility classes and animations shared across `<sbc-*>` Web Components. */
export const SBC_SHARED_PRIMITIVE_CSS = [
  SBC_UI_CONSTANTS.KEYFRAME_LIVE_PULSE,
  `.sbc-panel{background:${SBC_DESIGN_TOKENS.surface};border:1px solid ${SBC_DESIGN_TOKENS.border};border-radius:${SBC_DESIGN_TOKENS.radiusLg};color:${SBC_DESIGN_TOKENS.text};font-family:${SBC_DESIGN_TOKENS.fontSans}}`,
  `.sbc-card{background:${SBC_DESIGN_TOKENS.surfaceDeep};border:1px solid ${SBC_DESIGN_TOKENS.border};border-radius:${SBC_DESIGN_TOKENS.radiusMd};color:${SBC_DESIGN_TOKENS.text}}`,
  `.sbc-pill{display:inline-flex;align-items:center;gap:.35rem;border-radius:${SBC_DESIGN_TOKENS.radiusPill};padding:.24rem .62rem;font-size:.7rem;font-weight:800;letter-spacing:.07em;text-transform:uppercase;background:${SBC_DESIGN_TOKENS.surfaceElevated};color:${SBC_DESIGN_TOKENS.text};border:1px solid ${SBC_DESIGN_TOKENS.border}}`,
  `.sbc-pill-live{background:${SBC_DESIGN_TOKENS.danger};color:${SBC_DESIGN_TOKENS.onPrimary};border-color:transparent}`,
  `.sbc-btn{min-height:${SBC_DESIGN_TOKENS.hitTargetMin};padding:.48rem .95rem;border-radius:${SBC_DESIGN_TOKENS.radiusSm};border:1px solid ${SBC_DESIGN_TOKENS.borderStrong};background:${SBC_DESIGN_TOKENS.surfaceAlt};color:${SBC_DESIGN_TOKENS.text};font:700 .84rem ${SBC_DESIGN_TOKENS.fontSans};cursor:pointer}`,
  `.sbc-btn-primary{background:${SBC_DESIGN_TOKENS.primary};color:${SBC_DESIGN_TOKENS.onPrimary};border-color:transparent}`,
  `.sbc-btn-primary:hover:not(:disabled){background:${SBC_DESIGN_TOKENS.primaryHover}}`,
  `.sbc-tabular{font-family:${SBC_DESIGN_TOKENS.fontMono};font-variant-numeric:tabular-nums}`,
].join('\n');

/**
 * Shared document-level SPA shell CSS covering `:not(:defined)` FOUC containment,
 * `180ms` delayed boot shell reveal, reduced-motion safety, panel headers, and empty cards.
 */
export const SBC_SHELL_BASE_CSS = [
  `:not(:defined){visibility:hidden}`,
  `@keyframes sbcBootReveal{from{opacity:0}to{opacity:1}}`,
  `[data-boot-shell]{opacity:0;animation:sbcBootReveal 160ms ease ${SBC_UI_CONSTANTS.BOOT_SHELL_DELAY_MS}ms forwards}`,
  `@media (prefers-reduced-motion:reduce){[data-boot-shell]{animation-duration:.01ms;animation-delay:${SBC_UI_CONSTANTS.BOOT_SHELL_DELAY_MS}ms}}`,
  `.sbc-panel-header{margin:0 0 1.25rem;display:grid;gap:.35rem}`,
  `.sbc-panel-header h1{margin:0;font-family:${SBC_DESIGN_TOKENS.fontDisplay};font-size:clamp(1.35rem,2.4vw,1.9rem);font-weight:800;letter-spacing:-.02em;color:${SBC_DESIGN_TOKENS.text}}`,
  `.sbc-panel-header p{margin:0;font-size:.94rem;color:${SBC_DESIGN_TOKENS.textMuted};max-width:68ch}`,
  `.sbc-empty-card{padding:1.25rem;border-radius:${SBC_DESIGN_TOKENS.radiusMd};border:1px dashed ${SBC_DESIGN_TOKENS.borderStrong};background:${SBC_DESIGN_TOKENS.surface};color:${SBC_DESIGN_TOKENS.textSecondary};display:grid;gap:.5rem}`,
].join('\n');
