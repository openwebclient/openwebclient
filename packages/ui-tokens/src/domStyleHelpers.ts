/** Zero-dependency DOM object-narrowing and safe node-attachment helpers for style adoption. */

/** Prototype shape for constructable `CSSStyleSheet` implementations. */
export interface StyleSheetCtorProto {
  replaceSync?: (css: string) => void;
}

/** Minimal `<style>` element contract across real DOM and SSR/test mocks. */
export interface StyleElementLike {
  setAttribute?: (name: string, value: string) => void;
  getAttribute?: (name: string) => string | null;
  textContent?: string | null;
  tagName?: string;
}

/** Minimal `Document` contract for creating fallback `<style>` elements. */
export interface StyleOwnerDocumentLike {
  createElement?: (tag: string) => StyleElementLike;
}

/** Structural shadow-root / host contract for shared stylesheet adoption. */
export interface StyleRootLike {
  adoptedStyleSheets?: CSSStyleSheet[];
  querySelectorAll?: (selector: string) => ArrayLike<StyleElementLike>;
  childNodes?: ReadonlyArray<StyleElementLike> | ArrayLike<StyleElementLike>;
  ownerDocument?: StyleOwnerDocumentLike;
  appendChild?: (node: unknown) => void;
}

/** Returns `true` when `value` is a non-null plain or DOM object record. */
export const isStyleObjectLike = (value: unknown): value is object => {
  return typeof value === 'object' && value !== null;
};

export const isStyleRootLike = (value: unknown): value is StyleRootLike => isStyleObjectLike(value);
export const isStyleElementLike = (value: unknown): value is StyleElementLike => isStyleObjectLike(value);
export const hasReplaceSync = (proto: unknown): proto is StyleSheetCtorProto =>
  isStyleObjectLike(proto) && 'replaceSync' in proto && typeof proto.replaceSync === 'function';
export const isStyleOwnerDoc = (doc: unknown): doc is StyleOwnerDocumentLike =>
  isStyleObjectLike(doc) && 'createElement' in doc && typeof doc.createElement === 'function';

/** Calls `parent.appendChild(child)` safely across real DOM nodes and custom test mocks. */
export const appendStyleChildSafe = (parent: unknown, child: unknown): void => {
  if (!isStyleObjectLike(parent)) return;
  const append: unknown = Reflect.get(parent, 'appendChild');
  if (typeof append === 'function') {
    Reflect.apply(append, parent, [child]);
  }
};
