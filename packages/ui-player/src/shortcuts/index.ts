export { DEFAULT_PLAYER_SHORTCUTS, ShortcutRegistry } from './shortcutRegistry.ts';
export {
  ShortcutOverlayController,
  groupShortcutsByCategory,
  prefersReducedMotion,
  renderShortcutOverlayHtml,
} from './shortcutOverlay.ts';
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
