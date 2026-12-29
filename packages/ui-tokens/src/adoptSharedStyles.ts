import { appendStyleChildSafe, isStyleObjectLike } from './domStyleHelpers.ts';

/** Structural target accepted by {@link adoptSharedStyles} (real `ShadowRoot` or minimal DOM mock). */
export type SharedStyleTarget =
  | ShadowRoot
  | {
      adoptedStyleSheets?: CSSStyleSheet[];
      ownerDocument?: Document;
      appendChild?: (n: Node) => void;
    };

const sharedStyleCache = new Map<string, CSSStyleSheet>();
const fallbackAdoptedKeys = new WeakMap<object, Set<string>>();

const getOrCreateSharedSheet = (
  key: string,
  css: string,
  SheetCtor?: typeof CSSStyleSheet,
): CSSStyleSheet | null => {
  const cached = sharedStyleCache.get(key);
  if (cached) return cached;

  const Ctor = SheetCtor ?? (typeof CSSStyleSheet !== 'undefined' ? CSSStyleSheet : undefined);
  if (
    typeof Ctor !== 'function' ||
    !isStyleObjectLike(Ctor.prototype) ||
    typeof Reflect.get(Ctor.prototype, 'replaceSync') !== 'function'
  ) {
    return null;
  }

  try {
    const sheet = new Ctor();
    sheet.replaceSync(css);
    sharedStyleCache.set(key, sheet);
    return sheet;
  } catch {
    return null;
  }
};

const hasFallbackStyle = (root: object, key: string): boolean => {
  const queryAll: unknown = Reflect.get(root, 'querySelectorAll');
  if (typeof queryAll === 'function') {
    const nodes: unknown = Reflect.apply(queryAll, root, ['style[data-shared-key]']);
    if (isStyleObjectLike(nodes)) {
      const len: unknown = Reflect.get(nodes, 'length');
      if (typeof len === 'number') {
        for (let i = 0; i < len; i += 1) {
          const node: unknown = Reflect.get(nodes, i);
          const getAttr: unknown = isStyleObjectLike(node) ? Reflect.get(node, 'getAttribute') : undefined;
          if (typeof getAttr === 'function' && Reflect.apply(getAttr, node, ['data-shared-key']) === key) {
            return true;
          }
        }
      }
    }
    return false;
  }

  const childNodes: unknown = Reflect.get(root, 'childNodes');
  if (Array.isArray(childNodes)) {
    return childNodes.some((node) => {
      if (!isStyleObjectLike(node)) return false;
      const tag: unknown = Reflect.get(node, 'tagName');
      if (typeof tag === 'string' && tag.toUpperCase() !== 'STYLE') return false;
      const getAttr: unknown = Reflect.get(node, 'getAttribute');
      return typeof getAttr === 'function' && Reflect.apply(getAttr, node, ['data-shared-key']) === key;
    });
  }

  const recorded = fallbackAdoptedKeys.get(root);
  return recorded ? recorded.has(key) : false;
};

const insertFallbackStyle = (root: object, key: string, css: string): void => {
  if (hasFallbackStyle(root, key)) return;

  const ownerDoc: unknown = Reflect.get(root, 'ownerDocument');
  const doc = isStyleObjectLike(ownerDoc) ? ownerDoc : typeof document !== 'undefined' ? document : null;
  if (!isStyleObjectLike(doc)) return;

  const createElement: unknown = Reflect.get(doc, 'createElement');
  if (typeof createElement !== 'function') return;

  const styleEl: unknown = Reflect.apply(createElement, doc, ['style']);
  if (!isStyleObjectLike(styleEl)) return;

  const setAttribute: unknown = Reflect.get(styleEl, 'setAttribute');
  if (typeof setAttribute === 'function') {
    Reflect.apply(setAttribute, styleEl, ['data-shared-key', key]);
  }
  Reflect.set(styleEl, 'textContent', css);
  appendStyleChildSafe(root, styleEl);

  if (typeof Reflect.get(root, 'appendChild') === 'function') {
    let keys = fallbackAdoptedKeys.get(root);
    if (!keys) {
      keys = new Set<string>();
      fallbackAdoptedKeys.set(root, keys);
    }
    keys.add(key);
  }
};

/**
 * Adopts a module-cached constructable `CSSStyleSheet` keyed by `key` onto `root`,
 * falling back to an idempotent `<style data-shared-key="...">` node on legacy WebViews.
 * Returns `true` when constructable `adoptedStyleSheets` was used, or `false` on fallback.
 */
export const adoptSharedStyles = (
  root: SharedStyleTarget,
  key: string,
  css: string,
  SheetCtor?: typeof CSSStyleSheet,
): boolean => {
  if (!isStyleObjectLike(root)) return false;

  const adopted: unknown = Reflect.get(root, 'adoptedStyleSheets');
  if (Array.isArray(adopted)) {
    const sheet = getOrCreateSharedSheet(key, css, SheetCtor);
    if (sheet) {
      if (!adopted.includes(sheet)) {
        Reflect.set(root, 'adoptedStyleSheets', [...adopted, sheet]);
      }
      return true;
    }
  }

  insertFallbackStyle(root, key, css);
  return false;
};

/** Clears the module-level shared `CSSStyleSheet` cache (for tests and memory diagnostics). */
export const clearSharedStyleCache = (): void => {
  sharedStyleCache.clear();
};

/** Returns the number of cached constructable `CSSStyleSheet` instances currently retained. */
export const getSharedStyleCacheSize = (): number => {
  return sharedStyleCache.size;
};
