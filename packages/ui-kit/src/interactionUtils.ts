import { KEYBOARD_KEY } from './uiKitConstants.ts';
import {
  asInteractiveElement,
  isElementDisabled,
  isKeyboardEventLike,
  readRecordString,
  type DomControlLike,
} from './domGuards.ts';

const NON_TEXT_INPUT_TYPES = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit']);

/** Structural event input accepted by Shadow-DOM-safe target inspection helpers. */
export interface ComposedEventLike {
  readonly target?: EventTarget | { tagName?: string; type?: string; isContentEditable?: boolean } | null;
  composedPath?: () => ReadonlyArray<unknown>;
}

/** Resolves the true originating element of a DOM event across Shadow DOM boundaries. */
export const resolveEventOrigin = (event: ComposedEventLike | null | undefined): (HTMLElement & DomControlLike) | null => {
  if (!event) return null;
  const path = typeof event.composedPath === 'function' ? event.composedPath() : null;
  return asInteractiveElement((path && path[0]) || event.target || null);
};

/** Returns true when a keyboard event originated inside a text-entry control (even inside Shadow DOM). */
export const isEditableEventTarget = (event: ComposedEventLike | null | undefined): boolean => {
  const el = resolveEventOrigin(event);
  if (!el) return false;

  const tag = el.tagName?.toUpperCase() ?? '';
  if (tag === 'TEXTAREA') return true;
  if (el.isContentEditable) return true;
  if (tag === 'INPUT') {
    const inputType = (readRecordString(el, 'type') || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(inputType);
  }

  return false;
};

/** Returns true when the event originated inside a `<select>` or `<input type="range">` control. */
export const isNativeArrowControl = (event: ComposedEventLike | null | undefined): boolean => {
  const el = resolveEventOrigin(event);
  if (!el) return false;

  const tag = el.tagName?.toUpperCase() ?? '';
  if (tag === 'SELECT') return true;
  return tag === 'INPUT' && (readRecordString(el, 'type') || '').toLowerCase() === 'range';
};

/** Canonical roving focus orientation modes. */
export const ROVING_ORIENTATION = /*#__PURE__*/ Object.freeze({
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical',
} as const);

/** Directional orientation for `bindRovingFocusRow`. */
export type RovingOrientation = (typeof ROVING_ORIENTATION)[keyof typeof ROVING_ORIENTATION];

/** Options configuring `bindRovingFocusRow` directional keyboard/LRUD navigation. */
export interface RovingFocusOptions {
  orientation?: RovingOrientation;
  wrap?: boolean;
}

/** Binds roving Arrow/Home/End focus across interactive items inside a container and returns cleanup. */
export const bindRovingFocusRow = (
  container: HTMLElement | null | undefined,
  itemSelector: string,
  options: RovingFocusOptions = {},
): () => void => {
  if (!container || typeof container.addEventListener !== 'function') return () => {};

  const horizontal = (options.orientation ?? ROVING_ORIENTATION.HORIZONTAL) === ROVING_ORIENTATION.HORIZONTAL;
  const wrap = Boolean(options.wrap);
  const prevKey = horizontal ? KEYBOARD_KEY.ARROW_LEFT : KEYBOARD_KEY.ARROW_UP;
  const nextKey = horizontal ? KEYBOARD_KEY.ARROW_RIGHT : KEYBOARD_KEY.ARROW_DOWN;

  const onKeyDown = (e: Event): void => {
    if (!isKeyboardEventLike(e)) return;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key !== prevKey && e.key !== nextKey && e.key !== KEYBOARD_KEY.HOME && e.key !== KEYBOARD_KEY.END) return;

    const items = Array.from(container.querySelectorAll(itemSelector))
      .map((n) => asInteractiveElement(n))
      .filter((el): el is HTMLElement & DomControlLike => Boolean(el && !isElementDisabled(el) && el.style?.display !== 'none'));
    if (items.length === 0) return;

    const origin = resolveEventOrigin(e);
    const idx = origin ? items.indexOf(origin) : -1;
    if (idx < 0) return;

    let nextIdx = idx;
    if (e.key === KEYBOARD_KEY.HOME) nextIdx = 0;
    else if (e.key === KEYBOARD_KEY.END) nextIdx = items.length - 1;
    else if (e.key === nextKey) nextIdx = idx + 1 < items.length ? idx + 1 : wrap ? 0 : idx;
    else if (e.key === prevKey) nextIdx = idx - 1 >= 0 ? idx - 1 : wrap ? items.length - 1 : idx;

    if (nextIdx === idx) return;
    e.preventDefault?.();
    e.stopPropagation?.();

    const target = items[nextIdx];
    target?.focus?.();
    try {
      target?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    } catch (err) {
      if (!err) return;
    }
  };

  container.addEventListener('keydown', onKeyDown);
  return () => container.removeEventListener('keydown', onKeyDown);
};

/** Traps Tab/Shift+Tab and cycles Left/Right buttons cleanly inside an open modal container. */
export const trapModalFocusKeyDown = (container: ParentNode | null | undefined, event: KeyboardEvent): void => {
  if (!container) return;
  if (event.key !== KEYBOARD_KEY.TAB && event.key !== KEYBOARD_KEY.ARROW_LEFT && event.key !== KEYBOARD_KEY.ARROW_RIGHT) return;

  const focusables = Array.from(container.querySelectorAll('button, input, select, a'))
    .map((n) => asInteractiveElement(n))
    .filter((el): el is HTMLElement & DomControlLike => Boolean(el && !isElementDisabled(el) && el.style?.display !== 'none'));
  if (focusables.length === 0) return;

  const origin = resolveEventOrigin(event);
  const idx = origin ? focusables.indexOf(origin) : -1;
  const step = event.key === KEYBOARD_KEY.ARROW_LEFT || (event.key === KEYBOARD_KEY.TAB && event.shiftKey) ? -1 : 1;
  const nextIdx = idx < 0 ? 0 : (idx + step + focusables.length) % focusables.length;

  event.preventDefault?.();
  event.stopPropagation?.();
  focusables[nextIdx]?.focus?.();
};

/** Captures the focused element and returns a callback that restores it after a shadow DOM update. */
export const keepShadowFocus = (root: ShadowRoot | null | undefined, attrs: ReadonlyArray<string>): (() => void) | null => {
  const a = asInteractiveElement(root?.activeElement);
  if (!a) return null;
  for (const k of attrs) {
    const v = a.getAttribute(k);
    if (v) return () => {
      const n = root?.querySelector(`[${k}="${v.replace(/"/g, '\\"')}"]`);
      if (n) asInteractiveElement(n)?.focus?.();
    };
  }
  return null;
};
