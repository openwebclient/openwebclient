import type { KeyboardEventLike } from '@openwebclient/ui-kit/dom-utils';

/** Core player shortcut actions supported by the centralized `ShortcutRegistry`. */
export type CorePlayerShortcutAction =
  | 'play-pause'
  | 'seek-back'
  | 'seek-forward'
  | 'mute'
  | 'volume-up'
  | 'volume-down'
  | 'captions'
  | 'speed-down'
  | 'speed-up'
  | 'theater'
  | 'pip'
  | 'fullscreen'
  | 'skip'
  | 'shortcut-help';

/** Extensible player shortcut action identifier. */
export type PlayerShortcutAction = CorePlayerShortcutAction | (string & {});

/** Optional modifier flags for a registered shortcut binding. */
export interface ShortcutModifiers {
  readonly ctrl?: boolean | undefined;
  readonly meta?: boolean | undefined;
  readonly alt?: boolean | undefined;
  readonly shift?: boolean | undefined;
}

/** Normalized modifier state stored alongside each shortcut binding. */
export interface NormalizedModifiers {
  readonly ctrl: boolean;
  readonly meta: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
}

/** Context passed to a shortcut handler when a key combo is triggered. */
export interface ShortcutInvokeContext {
  readonly action: PlayerShortcutAction;
  readonly key: string;
  readonly combo: string;
  readonly event: KeyboardEventLike;
}

/** Declarative shortcut binding registered with `ShortcutRegistry`. */
export interface ShortcutBinding {
  readonly action: PlayerShortcutAction;
  readonly key: string;
  readonly description: string;
  readonly group?: string | undefined;
  readonly modifiers?: ShortcutModifiers | undefined;
  readonly preventDefault?: boolean | undefined;
  readonly handler?: ((ctx: ShortcutInvokeContext) => void) | undefined;
}

/** Diagnostic entry emitted when a duplicate key+modifier binding collides. */
export interface ShortcutConflict {
  readonly combo: string;
  readonly key: string;
  readonly modifiers: NormalizedModifiers;
  readonly existingAction: PlayerShortcutAction;
  readonly incomingAction: PlayerShortcutAction;
  readonly resolution: 'rejected' | 'replaced';
}

/** Conflict handling policy when registering a binding whose combo is already bound. */
export type ShortcutConflictPolicy = 'reject' | 'replace';

/** Minimal event-target contract accepted by `ShortcutRegistry.attach`. */
export interface ShortcutTargetLike {
  addEventListener?(type: string, listener: (ev: Event) => void): void;
  removeEventListener?(type: string, listener: (ev: Event) => void): void;
}

/** Configuration accepted by `ShortcutRegistry`. */
export interface ShortcutRegistryOptions {
  readonly conflictPolicy?: ShortcutConflictPolicy | undefined;
  readonly lrudMode?: boolean | undefined;
  readonly includeDefaults?: boolean | undefined;
  readonly handlers?: Partial<Record<string, (ctx: ShortcutInvokeContext) => void>> | undefined;
  readonly onAction?: ((ctx: ShortcutInvokeContext) => void) | undefined;
}

/** Single merged shortcut row rendered inside a grouped shortcut help section. */
export interface ShortcutOverlayRow {
  readonly action: PlayerShortcutAction;
  readonly keys: ReadonlyArray<string>;
  readonly description: string;
}

/** Grouped category section displayed by `ShortcutOverlayController`. */
export interface ShortcutGroup {
  readonly group: string;
  readonly rows: ReadonlyArray<ShortcutOverlayRow>;
}

/** Structural container element rendered by `ShortcutOverlayController`. */
export interface ShortcutOverlayContainerLike extends ShortcutTargetLike {
  innerHTML: string;
  hidden?: boolean;
  setAttribute?(name: string, value: string): void;
  getAttribute?(name: string): string | null;
  querySelector?(selector: string): ShortcutTargetLike | null;
}

/** Configuration accepted by `ShortcutOverlayController`. */
export interface ShortcutOverlayOptions {
  readonly container?: ShortcutOverlayContainerLike | null | undefined;
  readonly escapeTarget?: ShortcutTargetLike | null | undefined;
  readonly bindings?: ReadonlyArray<ShortcutBinding> | undefined;
  readonly getBindings?: (() => ReadonlyArray<ShortcutBinding>) | undefined;
  readonly matchMedia?: ((query: string) => { matches: boolean }) | undefined;
  readonly onToggle?: ((open: boolean) => void) | undefined;
}
