import type { InputEventBusLike, InputUnsubscribe } from '../spatialDom/types.ts';
import type { InputAction } from './constants.ts';

export type { InputEventBusLike, InputUnsubscribe };

/** Duck-typed subset of the DOM `Gamepad` snapshot for headless input extraction. */
export interface GamepadSnapshotLike {
  /** Zero-based hardware slot index used to isolate simultaneous controllers. */
  index?: number;
  connected?: boolean;
  buttons?: ReadonlyArray<{ pressed?: boolean } | null | undefined>;
  /** Normalized analog stick axes in `[-1, 1]` where `[0]` is X and `[1]` is Y. */
  axes?: ReadonlyArray<number>;
}

/** Discrete input action extracted from a gamepad button edge or analog axis deflection. */
export interface ExtractedGamepadAction {
  action: InputAction;
  source: 'gamepad' | 'gamepad-axis';
  gamepadIndex?: number;
}

/** Tuning parameters for analog deadzone gating and directional auto-repeat cadence. */
export interface GamepadPollerOptions {
  deadzone?: number;
  repeatDelayMs?: number;
  repeatIntervalMs?: number;
}

/** Collection of gamepad snapshots iterable or array-indexed from navigator state. */
export type GamepadCollectionLike =
  | Iterable<GamepadSnapshotLike | null | undefined>
  | ArrayLike<GamepadSnapshotLike | null | undefined>;

/**
 * Spatial navigation candidate tracked by the focus registry.
 */
export interface FocusableEntry {
  id: string;
  /** Horizontal anchor coordinate in viewport pixels from the left edge. */
  x: number;
  /** Vertical anchor coordinate in viewport pixels from the top edge. */
  y: number;
  group: string;
  disabled?: boolean;
  element?: { focus?: () => void } | null;
  [key: string]: unknown;
}

/**
 * Duck-typed subset of DOM `KeyboardEvent` accepted by `InputManager.handleKeyEvent`
 * so keyboard and Smart TV remote tests run without a live browser DOM.
 */
export interface KeyEventLike {
  key?: string;
  keyCode?: number;
  isComposing?: boolean;
  target?: EventTarget | { tagName?: string; isContentEditable?: boolean } | null;
}

/**
 * Normalized action payload emitted on `input:action` after resolving keyboard,
 * spatial D-pad, or gamepad input against the active focus state.
 */
export interface DispatchedInputAction {
  action: InputAction;
  source: string;
  focusedId: string | null;
}

/**
 * Minimal device classification hint used to select initial input modality.
 */
export interface InputDeviceContextHint {
  readonly clientClass?: string;
}

/**
 * Configuration for creating a unified pointer/spatial/gamepad `InputManager`.
 */
export interface CreateInputManagerOptions {
  eventBus?: Pick<InputEventBusLike, 'emit'> | null;
  deviceContext?: InputDeviceContextHint | null;
  initialMode?: string | null;
  gamepad?: GamepadPollerOptions;
}

/**
 * Unified input coordinator managing active interaction mode, spatial focus
 * registry, per-route focus restoration, and multi-gamepad polling.
 */
export interface InputManager {
  getMode(): string;
  getFocusedId(): string | null;
  setMode(nextMode: string): string;
  registerFocusable(id: string, meta?: Partial<FocusableEntry>): InputUnsubscribe;
  setFocus(id: string): FocusableEntry | null;
  moveSpatial(direction: InputAction): FocusableEntry | null;
  dispatchAction(action: InputAction | null | undefined, source?: string): DispatchedInputAction | null;
  handleKeyEvent(event: KeyEventLike): DispatchedInputAction | null;
  handlePointerActivity(): string;
  handleGamepadSnapshot(
    gamepad: GamepadSnapshotLike | null | undefined,
    previousButtons?: ReadonlyArray<boolean>,
  ): Array<DispatchedInputAction | null>;
  pollGamepads(
    gamepads: GamepadCollectionLike | null | undefined,
    nowMs?: number,
  ): Array<DispatchedInputAction | null>;
  resetGamepadState(gamepadIndex?: number): void;
  saveFocusState(pageKey: string): void;
  restoreFocusState(pageKey: string): FocusableEntry | null;
}
