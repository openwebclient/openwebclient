import { resolveEventOrigin, isEditableEventTarget, isNativeArrowControl, type KeyboardEventLike } from './domGuards.ts';
import type { NormalizedModifiers, PlayerShortcutAction, ShortcutBinding, ShortcutModifiers } from './types.ts';

const ARROW_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const SHIFT_SYMBOLS = new Set(['?', '<', '>', '!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '_', '+', '{', '}', '|', ':', '"', '~']);

const DEFAULT_SPECS: ReadonlyArray<readonly [PlayerShortcutAction, string, string, string]> = [
  ['play-pause', ' ', 'Play / Pause', 'Playback'], ['play-pause', 'k', 'Play / Pause', 'Playback'],
  ['seek-back', 'ArrowLeft', 'Seek backward', 'Playback'], ['seek-back', 'j', 'Seek backward', 'Playback'],
  ['seek-forward', 'ArrowRight', 'Seek forward', 'Playback'], ['seek-forward', 'l', 'Seek forward', 'Playback'],
  ['speed-down', '<', 'Decrease speed', 'Playback'], ['speed-down', '[', 'Decrease speed', 'Playback'],
  ['speed-up', '>', 'Increase speed', 'Playback'], ['speed-up', ']', 'Increase speed', 'Playback'],
  ['skip', 's', 'Skip segment', 'Playback'], ['mute', 'm', 'Mute / Unmute', 'Audio'],
  ['volume-up', 'ArrowUp', 'Volume up', 'Audio'], ['volume-down', 'ArrowDown', 'Volume down', 'Audio'],
  ['captions', 'c', 'Toggle captions', 'Display'], ['theater', 't', 'Toggle theater mode', 'Display'],
  ['pip', 'p', 'Toggle Picture-in-Picture', 'Display'], ['fullscreen', 'f', 'Toggle fullscreen', 'Display'],
  ['shortcut-help', '?', 'Keyboard shortcuts', 'Help'],
];

/** Canonical default player shortcut bindings covering playback, audio, display, and help. */
export const DEFAULT_PLAYER_SHORTCUTS: ReadonlyArray<ShortcutBinding> = DEFAULT_SPECS.map(
  ([action, key, description, group]) => ({ action, key, description, group }),
);

export const normalizeKey = (raw: string): string => {
  if (raw === ' ' || raw.toLowerCase() === 'space' || raw.toLowerCase() === 'spacebar') return ' ';
  return raw.length === 1 && /^[a-zA-Z]$/.test(raw) ? raw.toLowerCase() : raw;
};

export const normalizeMods = (key: string, mods?: ShortcutModifiers): NormalizedModifiers => ({
  ctrl: Boolean(mods?.ctrl),
  meta: Boolean(mods?.meta),
  alt: Boolean(mods?.alt),
  shift: SHIFT_SYMBOLS.has(key) ? false : Boolean(mods?.shift),
});

export const toComboKey = (key: string, mods?: ShortcutModifiers): string => {
  const normKey = normalizeKey(key);
  const m = normalizeMods(normKey, mods);
  return [m.ctrl ? 'ctrl' : '', m.meta ? 'meta' : '', m.alt ? 'alt' : '', m.shift ? 'shift' : '', normKey === ' ' ? 'space' : normKey].filter(Boolean).join('+');
};

export const isIgnoredShortcutOrigin = (event: KeyboardEventLike, normKey: string, lrudMode: boolean): boolean => {
  if (isEditableEventTarget(event)) return true;
  const origin = resolveEventOrigin(event);
  if (origin?.tagName?.toUpperCase() === 'SELECT') return true;

  const ce = origin?.getAttribute?.('contenteditable');
  if (ce === 'true' || ce === '') return true;
  return ARROW_KEYS.has(normKey) && (lrudMode || isNativeArrowControl(event));
};
