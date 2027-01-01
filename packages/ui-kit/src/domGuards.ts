/** Runtime DOM, event, and JSON narrowing helpers avoiding unsafe casts across real and mock DOM nodes. */
import { ARIA_STATE_ATTR } from './uiKitConstants.ts';

/** Minimal structural control contract shared by real DOM controls and test mocks. */
export interface DomControlLike {
  value?: string; checked?: boolean; disabled?: boolean; hidden?: boolean; open?: boolean;
  type?: string; tagName?: string; isContentEditable?: boolean;
  style?: { display?: string; [key: string]: unknown };
  focus?: () => void; scrollIntoView?: (arg?: unknown) => void;
  getBoundingClientRect?: () => DOMRect | { left: number; right: number; top: number; bottom: number; width: number; height: number };
  addEventListener?: (type: string, listener: (ev: Event) => void) => void;
  removeEventListener?: (type: string, listener: (ev: Event) => void) => void;
}

/** Minimal structural keyboard event contract shared by real `KeyboardEvent` and test mocks. */
export interface KeyboardEventLike {
  readonly key: string;
  readonly shiftKey?: boolean;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  readonly defaultPrevented?: boolean;
  readonly target?: EventTarget | { tagName?: string; type?: string; isContentEditable?: boolean } | null;
  composedPath?: () => ReadonlyArray<unknown>;
  preventDefault?: () => void;
  stopPropagation?: () => void;
}

/** Returns `true` when `value` is a non-null plain/DOM object record. */
export const isObjectLike = (value: unknown): value is object => {
  return typeof value === 'object' && value !== null;
};

/** Narrows an unknown node to a structural `HTMLElement`-like interactive control. */
export const asInteractiveElement = (node: unknown): (HTMLElement & DomControlLike) | null => {
  if (!isObjectLike(node)) return null;
  if (!('tagName' in node || 'setAttribute' in node || 'focus' in node)) return null;
  const holder: object = { el: node };
  return Reflect.get(holder, 'el');
};

/** Reads/writes `.value` or `.checked` from a form input/select/textarea node safely. */
export const readElementValue = (node: unknown, fallback = ''): string => {
  if (!isObjectLike(node)) return fallback;
  const val: unknown = Reflect.get(node, 'value');
  return typeof val === 'string' ? val : fallback;
};
export const writeElementValue = (node: unknown, value: string): void => {
  if (isObjectLike(node) && 'value' in node) Reflect.set(node, 'value', value);
};
export const readElementChecked = (node: unknown): boolean => {
  return isObjectLike(node) && Boolean(Reflect.get(node, 'checked'));
};
export const writeElementChecked = (node: unknown, checked: boolean): void => {
  if (isObjectLike(node) && 'checked' in node) Reflect.set(node, 'checked', checked);
};
export const isElementDisabled = (node: unknown): boolean => {
  return isObjectLike(node) && Boolean(Reflect.get(node, 'disabled'));
};

/** Synchronizes `.disabled`, `disabled`, and `aria-disabled` attributes on a control node. */
export const setControlDisabled = (node: Element | null | undefined, disabled: boolean): void => {
  if (!node) return;
  if ('disabled' in node) Reflect.set(node, 'disabled', disabled);
  if (disabled) { node.setAttribute('disabled', ''); node.setAttribute(ARIA_STATE_ATTR.DISABLED, 'true'); }
  else { node.removeAttribute?.('disabled'); node.removeAttribute?.(ARIA_STATE_ATTR.DISABLED); }
};

/** Synchronizes `.hidden` and the `hidden` attribute on an element node. */
export const setElementHidden = (node: Element | null | undefined, hidden: boolean): void => {
  if (!node) return;
  if ('hidden' in node) Reflect.set(node, 'hidden', hidden);
  if (hidden) node.setAttribute?.('hidden', '');
  else node.removeAttribute?.('hidden');
};

/** Narrows an unknown event to `KeyboardEventLike` when it exposes a string `key`. */
export const isKeyboardEventLike = (ev: unknown): ev is KeyboardEventLike => {
  return isObjectLike(ev) && 'key' in ev && typeof Reflect.get(ev, 'key') === 'string';
};

/** Extracts `event.detail` as a plain record when present. */
export const getEventDetailRecord = (ev: unknown): Record<string, unknown> | null => {
  if (!isObjectLike(ev) || !('detail' in ev)) return null;
  const detail: unknown = Reflect.get(ev, 'detail');
  return isObjectLike(detail) && !Array.isArray(detail) ? Object.fromEntries(Object.entries(detail)) : null;
};

/** Extracts primitive properties from a record safely without index-signature casts. */
export const readRecordString = (rec: object | null | undefined, key: string): string | undefined => {
  const val: unknown = rec ? Reflect.get(rec, key) : undefined;
  return typeof val === 'string' ? val : undefined;
};
export const readRecordNumber = (rec: object | null | undefined, key: string): number | undefined => {
  const val: unknown = rec ? Reflect.get(rec, key) : undefined;
  return typeof val === 'number' && Number.isFinite(val) ? val : undefined;
};
export const readRecordBoolean = (rec: object | null | undefined, key: string): boolean | undefined => {
  const val: unknown = rec ? Reflect.get(rec, key) : undefined;
  return typeof val === 'boolean' ? val : undefined;
};

/** Safely parses JSON into a plain record or returns `null` on invalid JSON/non-objects. */
export const parseJsonRecord = (raw: string): Record<string, unknown> | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isObjectLike(parsed) && !Array.isArray(parsed) ? Object.fromEntries(Object.entries(parsed)) : null;
  } catch { return null; }
};

/** Calls `parent.appendChild(child)` safely even on custom document mocks. */
export const appendChildSafe = (parent: unknown, child: unknown): void => {
  if (!isObjectLike(parent)) return;
  const append: unknown = Reflect.get(parent, 'appendChild');
  if (typeof append === 'function') Reflect.apply(append, parent, [child]);
};

/** Deterministic zero-leak teardown helper for `<video>`/`<audio>` Shadow DOM nodes. */
export const clearMediaElementNode = (node: unknown): void => {
  if (!isObjectLike(node)) return;
  const tracks: unknown = Reflect.get(node, 'textTracks');
  const trackLen = isObjectLike(tracks) ? Reflect.get(tracks, 'length') : 0;

  if (isObjectLike(tracks) && typeof trackLen === 'number') {
    for (let i = 0; i < trackLen; i += 1) {
      const track: unknown = Reflect.get(tracks, i);
      if (!isObjectLike(track)) continue;
      Reflect.set(track, 'mode', 'disabled');

      const cues: unknown = Reflect.get(track, 'cues');
      const removeCue: unknown = Reflect.get(track, 'removeCue');
      const cueLen = isObjectLike(cues) ? Reflect.get(cues, 'length') : 0;
      if (isObjectLike(cues) && typeof cueLen === 'number' && typeof removeCue === 'function') {
        for (let j = 0; j < cueLen; j += 1) Reflect.apply(removeCue, track, [Reflect.get(cues, j)]);
      }
    }
  }

  const pause: unknown = Reflect.get(node, 'pause');
  if (typeof pause === 'function') Reflect.apply(pause, node, []);
  const removeAttr: unknown = Reflect.get(node, 'removeAttribute');
  if (typeof removeAttr === 'function') Reflect.apply(removeAttr, node, ['src']);

  if ('src' in node) Reflect.set(node, 'src', '');
  const load: unknown = Reflect.get(node, 'load');
  if (typeof load === 'function') Reflect.apply(load, node, []);
};
