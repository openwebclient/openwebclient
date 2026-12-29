import { isEditableEventTarget, isKeyboardEventLike, isNativeArrowControl, resolveEventOrigin, type KeyboardEventLike } from '@openwebclient/ui-kit/dom-utils';
import type {
  NormalizedModifiers, PlayerShortcutAction, ShortcutBinding, ShortcutConflict, ShortcutConflictPolicy,
  ShortcutInvokeContext, ShortcutModifiers, ShortcutRegistryOptions, ShortcutTargetLike,
} from './types.ts';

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

const normalizeKey = (raw: string): string => {
  if (raw === ' ' || raw.toLowerCase() === 'space' || raw.toLowerCase() === 'spacebar') return ' ';
  return raw.length === 1 && /^[a-zA-Z]$/.test(raw) ? raw.toLowerCase() : raw;
};

const normalizeMods = (key: string, mods?: ShortcutModifiers): NormalizedModifiers => {
  return { ctrl: Boolean(mods?.ctrl), meta: Boolean(mods?.meta), alt: Boolean(mods?.alt), shift: SHIFT_SYMBOLS.has(key) ? false : Boolean(mods?.shift) };
};

const toComboKey = (key: string, mods?: ShortcutModifiers): string => {
  const normKey = normalizeKey(key);
  const m = normalizeMods(normKey, mods);
  return [m.ctrl ? 'ctrl' : '', m.meta ? 'meta' : '', m.alt ? 'alt' : '', m.shift ? 'shift' : '', normKey === ' ' ? 'space' : normKey].filter(Boolean).join('+');
};

const isIgnoredOrigin = (event: KeyboardEventLike, normKey: string, lrudMode: boolean): boolean => {
  if (isEditableEventTarget(event)) return true;
  const origin = resolveEventOrigin(event);
  if (origin?.tagName?.toUpperCase() === 'SELECT') return true;
  const ce = origin?.getAttribute?.('contenteditable');
  if (ce === 'true' || ce === '') return true;
  return ARROW_KEYS.has(normKey) && (lrudMode || isNativeArrowControl(event));
};

/** Centralized, conflict-checked keyboard shortcut registry for `<sbc-video-player>`. */
export class ShortcutRegistry {
  private readonly bindings = new Map<string, ShortcutBinding>();
  private readonly conflicts: ShortcutConflict[] = [];
  private readonly attached: Array<{ target: ShortcutTargetLike; listener: (ev: Event) => void }> = [];
  private readonly policy: ShortcutConflictPolicy;
  private readonly handlers: Partial<Record<string, (ctx: ShortcutInvokeContext) => void>>;
  private readonly onAction: ((ctx: ShortcutInvokeContext) => void) | undefined;
  private lrudMode: boolean;
  private destroyed = false;

  /** Creates a `ShortcutRegistry` and optionally pre-loads `DEFAULT_PLAYER_SHORTCUTS`. */
  constructor(options: ShortcutRegistryOptions = {}) {
    this.policy = options.conflictPolicy ?? 'reject';
    this.lrudMode = Boolean(options.lrudMode);
    this.handlers = options.handlers ?? {};
    this.onAction = options.onAction;
    if (options.includeDefaults) this.registerAll(DEFAULT_PLAYER_SHORTCUTS);
  }

  /** Sets Smart TV LRUD mode (`true` preserves arrow navigation). */
  setLrudMode(enabled: boolean): void { this.lrudMode = Boolean(enabled); }
  isLrudMode(): boolean { return this.lrudMode; }

  /** Registers a binding; suppresses or replaces duplicate key+modifier combos with diagnostics. */
  register(binding: ShortcutBinding, options?: { replace?: boolean }): boolean {
    if (this.destroyed) return false;
    const normKey = normalizeKey(binding.key);
    const modifiers = normalizeMods(normKey, binding.modifiers);
    const combo = toComboKey(normKey, modifiers);

    const existing = this.bindings.get(combo);
    if (existing) {
      const replace = options?.replace ?? this.policy === 'replace';
      const resolution = replace ? 'replaced' : 'rejected';
      this.conflicts.push({ combo, key: normKey, modifiers, existingAction: existing.action, incomingAction: binding.action, resolution });
      if (!replace) return false;
    }

    this.bindings.set(combo, { ...binding, key: normKey, modifiers });
    return true;
  }
  /** Registers multiple bindings sequentially and returns the count accepted. */
  registerAll(bindings: ReadonlyArray<ShortcutBinding>, options?: { replace?: boolean }): number {
    let count = 0;
    for (const b of bindings) if (this.register(b, options)) count += 1;
    return count;
  }
  /** Removes a binding for the specified key+modifiers combo. */
  unregister(key: string, modifiers?: ShortcutModifiers): boolean { return this.bindings.delete(toComboKey(key, modifiers)); }
  /** Returns `true` if a binding exists for `key` and optional `modifiers`. */
  hasBinding(key: string, modifiers?: ShortcutModifiers): boolean { return this.bindings.has(toComboKey(key, modifiers)); }
  /** Returns all active bindings in registration order. */
  getBindings(): ReadonlyArray<ShortcutBinding> { return [...this.bindings.values()]; }
  /** Returns `true` if any conflict (or a conflict for `key`+`modifiers`) was recorded. */
  hasConflict(key?: string, modifiers?: ShortcutModifiers): boolean {
    return key === undefined ? this.conflicts.length > 0 : this.conflicts.some((c) => c.combo === toComboKey(key, modifiers));
  }
  /** Returns deterministic conflict diagnostics recorded during registration. */
  getConflicts(): ReadonlyArray<ShortcutConflict> { return [...this.conflicts]; }
  /** Dispatches a keyboard event through the registry; returns `true` when handled. */
  handleKeyDown(event: KeyboardEventLike): boolean {
    if (this.destroyed || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return false;
    const normKey = normalizeKey(event.key);
    if (isIgnoredOrigin(event, normKey, this.lrudMode)) return false;

    const combo = toComboKey(normKey, { shift: Boolean(event.shiftKey) });
    const binding = this.bindings.get(combo);
    if (!binding) return false;

    if (binding.preventDefault !== false) { event.preventDefault?.(); event.stopPropagation?.(); }
    const ctx: ShortcutInvokeContext = { action: binding.action, key: normKey, combo, event };
    binding.handler?.(ctx);
    this.handlers[binding.action]?.(ctx);
    this.onAction?.(ctx);
    return true;
  }
  /** Attaches a `keydown` listener on `target` and returns a single-target cleanup callback. */
  attach(target: ShortcutTargetLike | null | undefined): () => void {
    if (this.destroyed || !target || typeof target.addEventListener !== 'function') return () => {};
    const listener = (ev: Event): void => { if (isKeyboardEventLike(ev)) this.handleKeyDown(ev); };
    const entry = { target, listener };
    this.attached.push(entry);
    target.addEventListener('keydown', listener);
    return () => {
      target.removeEventListener?.('keydown', listener);
      const idx = this.attached.indexOf(entry);
      if (idx >= 0) this.attached.splice(idx, 1);
    };
  }
  /** Detaches all attached listeners and clears registered bindings with zero leaks. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const entry of [...this.attached]) entry.target.removeEventListener?.('keydown', entry.listener);
    this.attached.length = 0;
    this.bindings.clear();
  }
}
