/** Zero-dependency DOM object-narrowing and safe node-attachment helpers for style adoption. */

/** Returns `true` when `value` is a non-null plain or DOM object record. */
export const isStyleObjectLike = (value: unknown): value is object => {
  return typeof value === 'object' && value !== null;
};

/** Calls `parent.appendChild(child)` safely across real DOM nodes and custom test mocks. */
export const appendStyleChildSafe = (parent: unknown, child: unknown): void => {
  if (!isStyleObjectLike(parent)) return;
  const append: unknown = Reflect.get(parent, 'appendChild');
  if (typeof append === 'function') {
    Reflect.apply(append, parent, [child]);
  }
};
