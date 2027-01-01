import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Closed-world track toggle sentinel values for `createUniversalTrackCoordinator`. */
export const TRACK_TOGGLE_MODE = /*#__PURE__*/ Object.freeze({
  OFF: 'off',
} as const);

/** Canonical track toggle sentinel value (`'off'`). */
export type TrackToggleMode = (typeof TRACK_TOGGLE_MODE)[keyof typeof TRACK_TOGGLE_MODE];

/** Ordered canonical track toggle sentinel values. */
export const TRACK_TOGGLE_MODES: readonly TrackToggleMode[] = freezeEnumValues(TRACK_TOGGLE_MODE);
/** Runtime type guard verifying whether a value is a canonical `TrackToggleMode`. */
export const isTrackToggleMode = createEnumGuard(TRACK_TOGGLE_MODES);
