const NON_TEXT_INPUT_TYPES = new Set([
  'button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit',
]);

/** Minimal structural DOM control contract inspected across Shadow DOM boundaries. */
export interface ShortcutOriginLike {
  readonly tagName?: string | undefined;
  readonly type?: string | undefined;
  readonly isContentEditable?: boolean | undefined;
  getAttribute?(name: string): string | null;
}

/** Structural keyboard event contract accepted by `ShortcutRegistry` without requiring DOM globals. */
export interface KeyboardEventLike {
  readonly key: string;
  readonly ctrlKey?: boolean | undefined;
  readonly metaKey?: boolean | undefined;
  readonly altKey?: boolean | undefined;
  readonly shiftKey?: boolean | undefined;
  readonly defaultPrevented?: boolean | undefined;
  readonly target?: EventTarget | ShortcutOriginLike | null | undefined;
  composedPath?: () => ReadonlyArray<unknown>;
  preventDefault?: () => void;
  stopPropagation?: () => void;
}

const isOriginLike = (candidate: unknown): candidate is ShortcutOriginLike => {
  if (!candidate || typeof candidate !== 'object') return false;
  return 'tagName' in candidate || 'isContentEditable' in candidate || 'getAttribute' in candidate;
};

/** Narrows an unknown event to `KeyboardEventLike` when it exposes a string `key`. */
export const isKeyboardEventLike = (ev: unknown): ev is KeyboardEventLike => {
  return Boolean(ev && typeof ev === 'object' && 'key' in ev && typeof ev.key === 'string');
};

/** Resolves the true originating element of a DOM event across Shadow DOM boundaries via `composedPath()`. */
export const resolveEventOrigin = (
  event: Pick<KeyboardEventLike, 'target' | 'composedPath'> | null | undefined,
): ShortcutOriginLike | null => {
  if (!event) return null;
  const path = typeof event.composedPath === 'function' ? event.composedPath() : null;
  const first = path && path.length > 0 ? path[0] : event.target;
  return isOriginLike(first) ? first : null;
};

/** Returns `true` when a keyboard event originated inside a text-entry control (even inside Shadow DOM). */
export const isEditableEventTarget = (
  event: Pick<KeyboardEventLike, 'target' | 'composedPath'> | null | undefined,
): boolean => {
  const el = resolveEventOrigin(event);
  if (!el) return false;

  const tag = el.tagName?.toUpperCase() ?? '';
  if (tag === 'TEXTAREA') return true;
  if (el.isContentEditable) return true;
  if (tag === 'INPUT') {
    const inputType = (typeof el.type === 'string' ? el.type : 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(inputType);
  }
  return false;
};

/** Returns `true` when the event originated inside a `<select>` or `<input type="range">` control. */
export const isNativeArrowControl = (
  event: Pick<KeyboardEventLike, 'target' | 'composedPath'> | null | undefined,
): boolean => {
  const el = resolveEventOrigin(event);
  if (!el) return false;

  const tag = el.tagName?.toUpperCase() ?? '';
  if (tag === 'SELECT') return true;
  return tag === 'INPUT' && (typeof el.type === 'string' ? el.type : '').toLowerCase() === 'range';
};

/** Escapes HTML special characters for safe string interpolation. */
export const escapeHtml = (value: unknown): string => {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};
