import {
  appendStyleChildSafe,
  hasReplaceSync,
  isStyleElementLike,
  isStyleObjectLike,
  isStyleOwnerDoc,
  isStyleRootLike,
  type StyleRootLike,
} from './domStyleHelpers.ts';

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
  if (typeof Ctor !== 'function' || !hasReplaceSync(Ctor.prototype)) {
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

const hasFallbackStyle = (root: StyleRootLike, key: string): boolean => {
  if (typeof root.querySelectorAll === 'function') {
    const nodes = root.querySelectorAll('style[data-shared-key]');
    if (isStyleObjectLike(nodes) && typeof nodes.length === 'number') {
      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];
        if (isStyleElementLike(node) && typeof node.getAttribute === 'function' && node.getAttribute('data-shared-key') === key) {
          return true;
        }
      }
    }
    return false;
  }

  if (Array.isArray(root.childNodes)) {
    return root.childNodes.some((node) => {
      if (!isStyleElementLike(node)) return false;
      if (typeof node.tagName === 'string' && node.tagName.toUpperCase() !== 'STYLE') return false;
      return typeof node.getAttribute === 'function' && node.getAttribute('data-shared-key') === key;
    });
  }

  const recorded = fallbackAdoptedKeys.get(root);
  return recorded ? recorded.has(key) : false;
};

const insertFallbackStyle = (root: StyleRootLike, key: string, css: string): void => {
  if (hasFallbackStyle(root, key)) return;

  const doc = isStyleOwnerDoc(root.ownerDocument)
    ? root.ownerDocument
    : typeof document !== 'undefined' && isStyleOwnerDoc(document)
      ? document
      : null;
  if (!doc || typeof doc.createElement !== 'function') return;

  const styleEl = doc.createElement('style');
  if (!isStyleObjectLike(styleEl)) return;

  styleEl.setAttribute?.('data-shared-key', key);
  styleEl.textContent = css;
  appendStyleChildSafe(root, styleEl);

  if (typeof root.appendChild === 'function') {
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
  if (!isStyleRootLike(root)) return false;

  const adopted = root.adoptedStyleSheets;
  if (Array.isArray(adopted)) {
    const sheet = getOrCreateSharedSheet(key, css, SheetCtor);
    if (sheet) {
      if (!adopted.includes(sheet)) {
        root.adoptedStyleSheets = [...adopted, sheet];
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
