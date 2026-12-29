/** Minimal media query match result returned by `MatchMediaFn`. */
export interface MediaQueryMatchResult {
  readonly matches: boolean;
}

/** Injectable browser `window.matchMedia` function contract. */
export type MatchMediaFn = (query: string) => MediaQueryMatchResult;

/** Resolves the active browser `window.matchMedia` helper, or `null` in SSR/headless Node. */
export const getMatchMedia = (): MatchMediaFn | null => {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia.bind(window);
  }
  return null;
};

/** Evaluates a CSS media query safely in browser or SSR environments. */
export const matchesMediaQuery = (query: string): boolean => {
  const mm = getMatchMedia();
  return Boolean(mm?.(query)?.matches);
};

/** Detects whether the runtime prefers reduced motion. */
export const detectReducedMotion = (): boolean => {
  return matchesMediaQuery('(prefers-reduced-motion: reduce)');
};

/** Detects whether the runtime reports `navigator.connection.saveData`. */
export const detectSaveData = (): boolean => {
  if (typeof navigator === 'undefined' || !navigator) return false;
  const conn: unknown = Reflect.get(navigator, 'connection');
  return Boolean(conn && typeof conn === 'object' && Reflect.get(conn, 'saveData'));
};

/** Resolves the global `HTMLElement` constructor in browsers or an SSR-safe fallback base class in Node. */
export const resolveNativeHtmlElementBase = (): { new (): HTMLElement } => {
  if (typeof HTMLElement !== 'undefined') return HTMLElement;
  const fallbackBox: object = { ctor: class {} };
  return Reflect.get(fallbackBox, 'ctor');
};
