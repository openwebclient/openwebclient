/** Canonical top-level state slice keys exposed by `DebugInspectorApi.getSlice`. */
export const DEBUG_SLICE_KEY = /*#__PURE__*/ Object.freeze({
  APP: 'app',
  STORE: 'store',
  PLAYER: 'player',
  DEVICE: 'device',
  FLAGS: 'flags',
} as const);

/** Top-level state slice key exposed by `DebugInspectorApi.getSlice`. */
export type DebugSliceKey = (typeof DEBUG_SLICE_KEY)[keyof typeof DEBUG_SLICE_KEY];

const DEBUG_SLICE_KEYS: ReadonlySet<string> = new Set(Object.values(DEBUG_SLICE_KEY));

/** Runtime type guard verifying whether a value is a canonical `DebugSliceKey`. */
export const isDebugSliceKey = (value: unknown): value is DebugSliceKey =>
  typeof value === 'string' && DEBUG_SLICE_KEYS.has(value);
