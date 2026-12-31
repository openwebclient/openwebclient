const freezeEnumValues = <T extends string>(obj: Readonly<Record<string, T>>): readonly T[] =>
  Object.freeze(Object.values<T>(obj));

const createEnumGuard = <T extends string>(vals: readonly T[]): ((value: unknown) => value is T) => {
  const set = new Set<string>(vals);
  return (value: unknown): value is T => typeof value === 'string' && set.has(value);
};

/** Closed-world focus target kinds preserved across `<sbc-recycler-rail>` re-renders. */
export const RECYCLER_FOCUS_KIND = Object.freeze({
  CARD: 'c',
  NAV: 'n',
} as const);

/** Union of canonical `RecyclerFocusKind` values. */
export type RecyclerFocusKind = (typeof RECYCLER_FOCUS_KIND)[keyof typeof RECYCLER_FOCUS_KIND];

/** Ordered canonical recycler focus kinds. */
export const RECYCLER_FOCUS_KINDS: readonly RecyclerFocusKind[] = freezeEnumValues(RECYCLER_FOCUS_KIND);

/** Runtime type guard for `RecyclerFocusKind`. */
export const isRecyclerFocusKind = createEnumGuard(RECYCLER_FOCUS_KINDS);

/** Closed-world keyboard navigation keys handled by `<sbc-recycler-rail>`. */
export const RECYCLER_NAV_KEY = Object.freeze({
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  HOME: 'Home',
  END: 'End',
} as const);

/** Union of canonical `RecyclerNavKey` values. */
export type RecyclerNavKey = (typeof RECYCLER_NAV_KEY)[keyof typeof RECYCLER_NAV_KEY];

/** Ordered canonical recycler navigation keys. */
export const RECYCLER_NAV_KEYS: readonly RecyclerNavKey[] = freezeEnumValues(RECYCLER_NAV_KEY);

/** Runtime type guard for `RecyclerNavKey`. */
export const isRecyclerNavKey = createEnumGuard(RECYCLER_NAV_KEYS);

/** Canonical custom events emitted by `<sbc-recycler-rail>`. */
export const RECYCLER_EVENT = Object.freeze({
  SELECT_ITEM: 'sbc-select-item',
} as const);

/** Canonical `data-*` attribute hooks used by `<sbc-recycler-rail>`. */
export const RECYCLER_DATA_ATTR = Object.freeze({
  ID: 'data-id',
  INDEX: 'data-index',
  SCROLL: 'data-scroll',
} as const);
