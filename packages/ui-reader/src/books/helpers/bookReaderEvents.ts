import {
  asInteractiveElement,
  emitComponentEvent,
  isElementDisabled,
  isKeyboardEventLike,
  type DomControlLike,
} from '@openwebclient/ui-kit/dom-utils';
import { resolveStageKeyCommand, type BookReaderState } from './bookReaderHelpers.ts';

/** Action callbacks invoked by keyboard/LRUD handlers on `<sbc-book-reader>`. */
export interface BookReaderKeyActions {
  navigate: (nextPage: number, focusSelector?: string) => void;
  setZoom: (zoomPct: number, focusSelector?: string) => void;
}

const FORM_CONTROL_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'OPTION']);

interface ReaderHostElement extends EventTarget {
  isConnected?: boolean;
  hidden?: boolean;
  closest?: (selector: string) => Element | null;
}

const isReaderHostElement = (host: EventTarget): host is ReaderHostElement =>
  typeof host === 'object' && host !== null;

const isTextOrFormInputTarget = (ev: Event, root: ShadowRoot): boolean => {
  const path = typeof ev.composedPath === 'function' ? ev.composedPath() : [ev.target];
  for (const node of path) {
    if (!node || typeof node !== 'object') continue;
    const el = asInteractiveElement(node);
    if (!el) continue;

    const tag = el.tagName?.toUpperCase() ?? '';
    if (tag === 'INPUT' && el.getAttribute?.('data-action') === 'scrubber') return false;
    if (FORM_CONTROL_TAGS.has(tag)) return true;

    const editable = el.getAttribute?.('contenteditable');
    if (editable !== null && editable !== undefined && editable !== 'false') return true;
  }

  const shadowActive = asInteractiveElement(root.activeElement);
  return Boolean(shadowActive && shadowActive.tagName?.toUpperCase() === 'SELECT');
};

/** Returns `true` when `<sbc-book-reader>` is connected and not inside a hidden panel. */
export const isReaderActiveAndVisible = (host: EventTarget): boolean => {
  if (!isReaderHostElement(host)) return false;
  if (host.isConnected === false || host.hidden === true) return false;
  if (typeof host.closest === 'function' && host.closest('[hidden]')) return false;
  return true;
};

const NON_TOOLBAR_ACTIONS = new Set(['scrubber', 'end-next-chapter']);

const getEnabledToolbarControls = (root: ShadowRoot): Array<HTMLElement & DomControlLike> =>
  Array.from(root.querySelectorAll('[data-action]'))
    .map((n) => asInteractiveElement(n))
    .filter((el): el is HTMLElement & DomControlLike => {
      if (!el || el.hasAttribute?.('disabled') || isElementDisabled(el)) return false;
      const act = el.getAttribute?.('data-action') ?? '';
      return !NON_TOOLBAR_ACTIONS.has(act);
    });

/** Handles host and document-level keyboard & LRUD focus transitions for `<sbc-book-reader>`. */
export const handleBookReaderKeyDown = (
  host: EventTarget,
  root: ShadowRoot | null,
  ev: Event,
  state: BookReaderState,
  actions: BookReaderKeyActions,
): void => {
  if (!isKeyboardEventLike(ev) || !root || !isReaderActiveAndVisible(host)) return;
  if (isTextOrFormInputTarget(ev, root)) return;

  const total = Math.max(1, state.pages.length);
  const pageIdx = Math.max(0, Math.min(total - 1, state.currentPage ?? 0));

  if (ev.key === 'Escape') {
    ev.preventDefault?.();
    ev.stopPropagation?.();
    emitComponentEvent(host, 'sbc-reader-close', { page: pageIdx, seriesId: state.seriesId });
    return;
  }

  const active = asInteractiveElement(root.activeElement);
  const toolbarControls = getEnabledToolbarControls(root);
  const toolbarIdx = active ? toolbarControls.findIndex((c) => Object.is(c, active)) : -1;

  if (toolbarIdx >= 0) {
    if (ev.key === 'ArrowDown') {
      ev.preventDefault?.();
      ev.stopPropagation?.();
      asInteractiveElement(root.querySelector('[data-reader-stage="true"]'))?.focus?.();
      return;
    }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault?.();
      ev.stopPropagation?.();
      const delta = ev.key === 'ArrowRight' ? 1 : -1;
      toolbarControls[(toolbarIdx + delta + toolbarControls.length) % toolbarControls.length]?.focus?.();
      return;
    }
    if (ev.key === 'Enter' || ev.key === ' ') return;
  }

  const isScrubber = active?.getAttribute?.('data-action') === 'scrubber';
  if (isScrubber && ev.key === 'ArrowUp') {
    ev.preventDefault?.();
    ev.stopPropagation?.();
    asInteractiveElement(root.querySelector('[data-reader-stage="true"]'))?.focus?.();
    return;
  }

  const isStage = active?.getAttribute?.('data-reader-stage') === 'true';
  if (isStage && ev.key === 'ArrowUp' && toolbarControls[0]) {
    ev.preventDefault?.();
    ev.stopPropagation?.();
    toolbarControls[0].focus?.();
    return;
  }
  if (isStage && ev.key === 'ArrowDown') {
    const scrubber = asInteractiveElement(root.querySelector('[data-action="scrubber"]'));
    if (scrubber) { ev.preventDefault?.(); ev.stopPropagation?.(); scrubber.focus?.(); return; }
  }

  const cmd = resolveStageKeyCommand(ev.key, state);
  if (!cmd) return;
  ev.preventDefault?.();
  ev.stopPropagation?.();
  const focusTarget = isStage ? '[data-reader-stage="true"]' : undefined;
  if (cmd.kind === 'page') actions.navigate(cmd.nextPage, focusTarget);
  else if (cmd.kind === 'zoom') actions.setZoom(cmd.zoomPct, focusTarget);
};

/** Restores keyboard focus after a book-reader render pass without unsafe casts. */
export const restoreBookReaderFocus = (root: ShadowRoot, selector: string | null): void => {
  if (!selector) return;
  let target = asInteractiveElement(root.querySelector(selector));
  if (target && isElementDisabled(target)) {
    const fallback = selector.includes('prev')
      ? (root.querySelector('button[data-action="next-chapter"]') ?? root.querySelector('button[data-action="next"]'))
      : (root.querySelector('button[data-action="prev-chapter"]') ?? root.querySelector('button[data-action="prev"]'));
    target = asInteractiveElement(fallback ?? root.querySelector('[data-reader-stage="true"]'));
  }
  target?.focus?.();
};
