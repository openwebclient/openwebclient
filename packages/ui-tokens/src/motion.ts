import { SBC_DATA_ATTRS } from './constants.ts';
export {
  startBoundedViewTransition,
  type BoundedViewTransitionOptions,
  type ViewTransitionDocumentLike,
  type ViewTransitionLike,
} from './motionTransition.ts';

/** Canonical motion intensity tiers applied to document roots or Shadow DOM hosts. */
export const MOTION_MODE = /*#__PURE__*/ Object.freeze({
  FULL: 'full',
  REDUCED: 'reduced',
  OFF: 'off',
} as const);

/** Motion intensity tier applied to document roots or Shadow DOM hosts. */
export type MotionMode = (typeof MOTION_MODE)[keyof typeof MOTION_MODE];

const MOTION_MODES: ReadonlySet<string> = new Set(Object.values(MOTION_MODE));

/** Runtime type guard verifying whether a value is a canonical `MotionMode`. */
export const isMotionMode = (value: unknown): value is MotionMode =>
  typeof value === 'string' && MOTION_MODES.has(value);

/** Minimal DOM element contract accepted by motion attribute helpers (SSR- and test-safe). */
export interface MotionTargetLike {
  getAttribute?: (name: string) => string | null;
  setAttribute?: (name: string, value: string) => void;
  removeAttribute?: (name: string) => void;
  readonly style?: {
    setProperty?: (name: string, value: string) => void;
    removeProperty?: (name: string) => void;
  };
}

/** Inputs used to select an appropriate motion tier for desktop, mobile, and Smart TV hardware. */
export interface MotionRecommendationInput {
  readonly lowTier?: boolean;
  readonly prefersReducedMotion?: boolean;
  readonly disableOnLowTier?: boolean;
  readonly override?: MotionMode | null;
}

/** Canonical CSS custom-property tokens for GPU-composited motion and indexed stagger delays. */
export const SBC_MOTION_TOKENS = Object.freeze({
  staggerIndexVar: '--sbc-stagger-index',
  staggerStepVar: '--sbc-stagger-step',
  staggerDelayExpr: 'calc(var(--sbc-stagger-index, 0) * var(--sbc-stagger-step, 35ms))',
  durationFast: 'var(--sbc-duration-fast, 140ms)',
  durationBase: 'var(--sbc-duration-base, 220ms)',
  durationSlow: 'var(--sbc-duration-slow, 380ms)',
  easeSpring: 'var(--sbc-ease-spring, cubic-bezier(0.22, 1, 0.36, 1))',
  easeDramatic: 'var(--sbc-ease-dramatic, cubic-bezier(0.16, 1, 0.3, 1))',
  easeSnappy: 'var(--sbc-ease-snappy, cubic-bezier(0.2, 0, 0, 1))',
});

/** Eight GPU-composited (`transform`/`opacity`) keyframes for OpenClient components and overlays. */
export const SBC_MOTION_KEYFRAMES_CSS = [
  '@keyframes sbcFadeIn{from{opacity:0}to{opacity:1}}',
  '@keyframes sbcSlideUp{from{opacity:0;transform:translate3d(0,14px,0)}to{opacity:1;transform:translate3d(0,0,0)}}',
  '@keyframes sbcScaleIn{from{opacity:0;transform:scale3d(.95,.95,1)}to{opacity:1;transform:scale3d(1,1,1)}}',
  '@keyframes sbcModalEnter{from{opacity:0;transform:translate3d(0,10px,0) scale3d(.97,.97,1)}to{opacity:1;transform:translate3d(0,0,0) scale3d(1,1,1)}}',
  '@keyframes sbcDrawerSlide{from{opacity:0;transform:translate3d(24px,0,0)}to{opacity:1;transform:translate3d(0,0,0)}}',
  '@keyframes sbcToastEnter{from{opacity:0;transform:translate3d(0,12px,0) scale3d(.96,.96,1)}to{opacity:1;transform:translate3d(0,0,0) scale3d(1,1,1)}}',
  '@keyframes sbcFocusPulse{0%,100%{transform:scale3d(1,1,1);opacity:1}50%{transform:scale3d(1.02,1.02,1);opacity:.92}}',
  '@keyframes sbcSkeletonWave{0%{transform:translate3d(-100%,0,0)}100%{transform:translate3d(100%,0,0)}}',
].join('');

/** Complete motion stylesheet with keyframes, `--sbc-stagger-index` helper, and `data-motion` damping. */
export const SBC_MOTION_CSS = [
  SBC_MOTION_KEYFRAMES_CSS,
  '.sbc-stagger{animation-delay:calc(var(--sbc-stagger-index,0) * var(--sbc-stagger-step,35ms))}',
  ':root[data-motion="reduced"],:host([data-motion="reduced"]){--sbc-duration-fast:1ms;--sbc-duration-base:1ms;--sbc-duration-slow:1ms;--sbc-hover-lift:0px;--sbc-hover-scale:1}',
  '[data-motion="reduced"] *,:host([data-motion="reduced"]) *{animation-duration:1ms!important;transition-duration:1ms!important;animation-delay:0ms!important}',
  '[data-motion="off"] *,:host([data-motion="off"]) *,:root[data-motion="off"] *{animation:none!important;transition:none!important;scroll-behavior:auto!important}',
  '@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}',
].join('');

const normalizeMotionMode = (raw: unknown): MotionMode | null =>
  isMotionMode(raw) ? raw : null;

/** Recommends a motion tier using precedence: explicit override > OS reduced-motion > TV low-tier. */
export const resolveRecommendedMotionMode = (input: MotionRecommendationInput = {}): MotionMode => {
  const override = normalizeMotionMode(input.override);
  if (override) return override;
  if (input.prefersReducedMotion) return MOTION_MODE.REDUCED;
  if (input.lowTier) return input.disableOnLowTier ? MOTION_MODE.OFF : MOTION_MODE.REDUCED;
  return MOTION_MODE.FULL;
};

/** Reads the active `data-motion` mode from `target` (defaults to `'full'`). */
export const resolveMotionMode = (target?: MotionTargetLike | null): MotionMode => {
  const root = target ?? (typeof document !== 'undefined' ? document.documentElement : null);
  return normalizeMotionMode(root?.getAttribute?.(SBC_DATA_ATTRS.MOTION)) ?? MOTION_MODE.FULL;
};

/** Applies `data-motion="reduced|off"` (or clears it for `'full'`) on `target` for low-tier TVs. */
export const applyMotionMode = (mode: MotionMode, target?: MotionTargetLike | null): MotionMode => {
  const normalized = normalizeMotionMode(mode) ?? MOTION_MODE.FULL;
  const root = target ?? (typeof document !== 'undefined' ? document.documentElement : null);
  if (!root) return normalized;

  if (normalized === MOTION_MODE.FULL) {
    root.removeAttribute?.(SBC_DATA_ATTRS.MOTION);
    root.style?.removeProperty?.('--sbc-duration-fast');
    root.style?.removeProperty?.('--sbc-duration-base');
    root.style?.removeProperty?.('--sbc-duration-slow');
    return normalized;
  }

  root.setAttribute?.(SBC_DATA_ATTRS.MOTION, normalized);
  const clampedMs = normalized === MOTION_MODE.OFF ? '0ms' : '1ms';
  root.style?.setProperty?.('--sbc-duration-fast', clampedMs);
  root.style?.setProperty?.('--sbc-duration-base', clampedMs);
  root.style?.setProperty?.('--sbc-duration-slow', clampedMs);
  return normalized;
};
