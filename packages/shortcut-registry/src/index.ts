export {
  DEFAULT_PLAYER_SHORTCUTS,
  ShortcutRegistry,
} from './shortcutRegistry.ts';
export {
  groupShortcutsByCategory,
  prefersReducedMotion,
  renderShortcutOverlayHtml,
  ShortcutOverlayController,
} from './shortcutOverlay.ts';
export type { KeyboardEventLike } from './domGuards.ts';
export type {
  CorePlayerShortcutAction,
  NormalizedModifiers,
  PlayerShortcutAction,
  ShortcutBinding,
  ShortcutConflict,
  ShortcutConflictPolicy,
  ShortcutGroup,
  ShortcutInvokeContext,
  ShortcutModifiers,
  ShortcutOverlayContainerLike,
  ShortcutOverlayOptions,
  ShortcutOverlayRow,
  ShortcutRegistryOptions,
  ShortcutTargetLike,
} from './types.ts';
