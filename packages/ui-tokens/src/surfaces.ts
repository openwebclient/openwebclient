/**
 * Layered depth elevation, specular top-rim highlights, backdrop-blur glassmorphism with
 * opaque fallbacks, and fluid `clamp()` typography tokens for OpenClient UI components.
 */
export const SBC_SURFACE_TOKENS = Object.freeze({
  depth0: 'var(--sbc-surface-deep, #08090d)',
  depth1: 'var(--sbc-surface, #14161d)',
  depth2: 'var(--sbc-surface-alt, #1b1e28)',
  depth3: 'var(--sbc-surface-elevated, #232734)',
  shadowDepth1: 'var(--sbc-card-shadow, 0 10px 28px rgba(0, 0, 0, 0.52))',
  shadowDepth2: 'var(--sbc-card-hover-shadow, 0 20px 44px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.18))',
  shadowDepth3: 'var(--sbc-hero-shadow, 0 24px 64px rgba(0, 0, 0, 0.72))',
  borderSubtle: 'var(--sbc-border, rgba(255, 255, 255, 0.08))',
  borderStrong: 'var(--sbc-border-strong, rgba(255, 255, 255, 0.18))',
  specularTop: 'var(--sbc-specular-top, inset 0 1px 0 rgba(255, 255, 255, 0.08))',
  specularRim: 'var(--sbc-specular-rim, inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 0 0 0 1px rgba(255, 255, 255, 0.06))',
  glassFallback: 'var(--sbc-surface-glass-opaque, #14161d)',
  glassOverlay: 'var(--sbc-surface-glass, rgba(11, 12, 16, 0.82))',
  glassBlur: 'var(--sbc-glass-blur, blur(16px) saturate(140%))',
  typeDisplay: 'var(--sbc-type-display, clamp(1.65rem, 1.2rem + 2.2vw, 3rem))',
  typeHeadline: 'var(--sbc-type-headline, clamp(1.25rem, 1.05rem + 1.1vw, 1.9rem))',
  typeTitle: 'var(--sbc-type-title, clamp(1.02rem, 0.96rem + 0.4vw, 1.25rem))',
  typeBody: 'var(--sbc-type-body, clamp(0.875rem, 0.84rem + 0.18vw, 1rem))',
  typeCaption: 'var(--sbc-type-caption, clamp(0.72rem, 0.7rem + 0.1vw, 0.8125rem))',
});

/** Reusable surface elevation, glassmorphism (with opaque TV fallback), and fluid typography CSS classes. */
export const SBC_SURFACES_CSS = [
  `.sbc-surface-1{background:${SBC_SURFACE_TOKENS.depth1};border:1px solid ${SBC_SURFACE_TOKENS.borderSubtle};box-shadow:${SBC_SURFACE_TOKENS.specularTop},${SBC_SURFACE_TOKENS.shadowDepth1}}`,
  `.sbc-surface-2{background:${SBC_SURFACE_TOKENS.depth2};border:1px solid ${SBC_SURFACE_TOKENS.borderStrong};box-shadow:${SBC_SURFACE_TOKENS.specularRim},${SBC_SURFACE_TOKENS.shadowDepth2}}`,
  `.sbc-surface-3{background:${SBC_SURFACE_TOKENS.depth3};border:1px solid ${SBC_SURFACE_TOKENS.borderStrong};box-shadow:${SBC_SURFACE_TOKENS.specularRim},${SBC_SURFACE_TOKENS.shadowDepth3}}`,
  `.sbc-glass{background:${SBC_SURFACE_TOKENS.glassFallback};border:1px solid ${SBC_SURFACE_TOKENS.borderSubtle};box-shadow:${SBC_SURFACE_TOKENS.specularTop}}`,
  `@supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)){.sbc-glass{background:${SBC_SURFACE_TOKENS.glassOverlay};-webkit-backdrop-filter:${SBC_SURFACE_TOKENS.glassBlur};backdrop-filter:${SBC_SURFACE_TOKENS.glassBlur}}}`,
  `.sbc-type-display{font-size:${SBC_SURFACE_TOKENS.typeDisplay};line-height:1.08;letter-spacing:-.03em;text-wrap:balance}`,
  `.sbc-type-headline{font-size:${SBC_SURFACE_TOKENS.typeHeadline};line-height:1.16;letter-spacing:-.02em;text-wrap:balance}`,
  `.sbc-type-title{font-size:${SBC_SURFACE_TOKENS.typeTitle};line-height:1.25;letter-spacing:-.01em}`,
  `.sbc-type-body{font-size:${SBC_SURFACE_TOKENS.typeBody};line-height:1.5;text-wrap:pretty}`,
  `.sbc-type-caption{font-size:${SBC_SURFACE_TOKENS.typeCaption};line-height:1.35}`,
].join('\n');
