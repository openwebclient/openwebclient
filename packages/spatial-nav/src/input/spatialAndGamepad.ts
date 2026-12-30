import { directionalDistance } from '../spatialDom/directionalMath.ts';
import {
  DEFAULT_GAMEPAD_DEADZONE,
  GAMEPAD_BUTTON_TO_ACTION,
  INPUT_ACTIONS,
  type InputAction,
} from './constants.ts';
import type {
  DispatchedInputAction,
  ExtractedGamepadAction,
  FocusableEntry,
  GamepadSnapshotLike,
  KeyEventLike,
} from './types.ts';

export type {
  DispatchedInputAction,
  ExtractedGamepadAction,
  FocusableEntry,
  GamepadSnapshotLike,
  KeyEventLike,
};

/** Weights off-axis distance more heavily so D-pad moves prefer aligned rows/columns. */
const ORTHOGONAL_AXIS_PENALTY = 2.5;

/**
 * Tuning options for single-snapshot gamepad action extraction.
 */
export interface ExtractGamepadActionsOptions {
  deadzone?: number;
}

/** Finds the lowest-cost directional focus candidate in `focusRegistry` relative to `current`. */
export const findBestSpatialTarget = (
  focusRegistry: ReadonlyMap<string, FocusableEntry>,
  current: FocusableEntry,
  direction: InputAction,
): FocusableEntry | null => {
  let best: FocusableEntry | null = null;
  let bestScore = Infinity;

  for (const candidate of focusRegistry.values()) {
    if (candidate.id === current.id || candidate.disabled) continue;

    const score = directionalDistance(current, candidate, direction, {
      orthogonalPenalty: ORTHOGONAL_AXIS_PENALTY,
    });
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
};

/** Resolves a normalized directional `InputAction` from analog stick `[x, y]` axes. */
export const resolveAxisDirection = (
  axes: ReadonlyArray<number> | null | undefined,
  deadzone = DEFAULT_GAMEPAD_DEADZONE,
): InputAction | null => {
  if (!Array.isArray(axes) || axes.length < 2) return null;

  const ax = axes[0] ?? 0;
  const ay = axes[1] ?? 0;
  const absX = Math.abs(ax);
  const absY = Math.abs(ay);

  if (absX <= deadzone && absY <= deadzone) return null;

  if (absX >= absY) {
    return ax > 0 ? INPUT_ACTIONS.RIGHT : INPUT_ACTIONS.LEFT;
  }

  return ay > 0 ? INPUT_ACTIONS.DOWN : INPUT_ACTIONS.UP;
};

/** Extracts discrete button-edge and analog-axis actions from a single gamepad snapshot. */
export const extractGamepadActions = (
  gamepad: GamepadSnapshotLike | null | undefined,
  previousButtons: ReadonlyArray<boolean> = [],
  options: ExtractGamepadActionsOptions = {},
): ExtractedGamepadAction[] => {
  if (!gamepad || gamepad.connected === false) return [];

  const actions: ExtractedGamepadAction[] = [];
  const gamepadIndex = typeof gamepad.index === 'number' ? gamepad.index : undefined;
  const deadzone = options.deadzone ?? DEFAULT_GAMEPAD_DEADZONE;

  const withIndex = (action: InputAction, source: 'gamepad' | 'gamepad-axis'): ExtractedGamepadAction =>
    gamepadIndex !== undefined ? { action, source, gamepadIndex } : { action, source };

  if (Array.isArray(gamepad.buttons)) {
    for (let i = 0; i < gamepad.buttons.length; i += 1) {
      const pressed = Boolean(gamepad.buttons[i]?.pressed);
      const wasPressed = Boolean(previousButtons[i]);
      const mapped = GAMEPAD_BUTTON_TO_ACTION[i];

      if (pressed && !wasPressed && mapped) {
        actions.push(withIndex(mapped, 'gamepad'));
      }
    }
  }

  const axisAction = resolveAxisDirection(gamepad.axes, deadzone);
  if (axisAction) {
    actions.push(withIndex(axisAction, 'gamepad-axis'));
  }

  return actions;
};
