/** Freezes and returns the ordered values of a closed-world enum object. */
export const freezeEnumValues = <T extends string>(obj: Readonly<Record<string, T>>): readonly T[] =>
  /*#__PURE__*/ Object.freeze(Object.values<T>(obj));

/** Creates a runtime `Set`-backed type guard for a closed-world string enum. */
export const createEnumGuard = <T extends string>(vals: readonly T[]): ((value: unknown) => value is T) => {
  const set = new Set<string>(vals);
  return (value: unknown): value is T => typeof value === 'string' && set.has(value);
};
