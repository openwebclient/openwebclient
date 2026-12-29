import {
  asInteractiveElement,
  emitComponentEvent,
  isElementDisabled,
  isKeyboardEventLike,
  type DomControlLike,
} from '@openwebclient/ui-kit/dom-utils';
import { resolveStageKeyCommand, type BookReaderState } from './bookReaderHelpers.ts';

/** Handles host keyboard & LRUD focus transitions for `<sbc-book-reader>`. */
export const handleBookReaderKeyDown = (
  host: EventTarget,
  root: ShadowRoot | null,
  ev: Event,
  state: BookReaderState,
  actions: {
    navigate: (nextPage: number, focusSelector: string) => void;
    setZoom: (zoomPct: number, focusSelector: string) => void;
  },
): void => {
  if (!isKeyboardEventLike(ev) || !root) return;
  const active = asInteractiveElement(Reflect.get(root, 'activeElement'));
  if (!active) return;

  const total = Math.max(1, state.pages.length);
  const pageIdx = Math.max(0, Math.min(total - 1, state.currentPage ?? 0));

  if (ev.key === 'Escape') {
    ev.preventDefault?.();
    ev.stopPropagation?.();
    emitComponentEvent(host, 'sbc-reader-close', { page: pageIdx });
    return;
  }

  const isStage = active.getAttribute?.('data-reader-stage') === 'true';
  if (isStage) {
    if (ev.key === 'ArrowUp') {
      const firstTool = Array.from(root.querySelectorAll('[data-action]'))
        .map((n) => asInteractiveElement(n))
        .find((el): el is HTMLElement & DomControlLike => Boolean(el && !el.hasAttribute?.('disabled') && !isElementDisabled(el)));
      if (firstTool) { ev.preventDefault?.(); ev.stopPropagation?.(); firstTool.focus?.(); }
      return;
    }

    const cmd = resolveStageKeyCommand(ev.key, state);
    if (!cmd) return;
    ev.preventDefault?.();
    ev.stopPropagation?.();
    if (cmd.kind === 'page') actions.navigate(cmd.nextPage, '[data-reader-stage="true"]');
    else if (cmd.kind === 'zoom') actions.setZoom(cmd.zoomPct, '[data-reader-stage="true"]');
    return;
  }

  const toolbarControls = Array.from(root.querySelectorAll('[data-action]'))
    .map((n) => asInteractiveElement(n))
    .filter((el): el is HTMLElement & DomControlLike => Boolean(el && !el.hasAttribute?.('disabled') && !isElementDisabled(el)));
  const idx = toolbarControls.findIndex((c) => Object.is(c, active));
  if (idx < 0) return;

  if (ev.key === 'ArrowDown' && active.tagName !== 'SELECT') {
    ev.preventDefault?.();
    ev.stopPropagation?.();
    asInteractiveElement(root.querySelector('[data-reader-stage="true"]'))?.focus?.();
    return;
  }

  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
    ev.preventDefault?.();
    ev.stopPropagation?.();
    const delta = ev.key === 'ArrowRight' ? 1 : -1;
    toolbarControls[(idx + delta + toolbarControls.length) % toolbarControls.length]?.focus?.();
  }
};

/** Restores keyboard focus after a book-reader render pass without unsafe casts. */
export const restoreBookReaderFocus = (root: ShadowRoot, selector: string | null): void => {
  if (!selector) return;
  let target = asInteractiveElement(root.querySelector(selector));
  if (target && isElementDisabled(target)) {
    const fallback = selector.includes('prev') ? 'button[data-action="next"]' : 'button[data-action="prev"]';
    target = asInteractiveElement(root.querySelector(fallback) ?? root.querySelector('[data-reader-stage="true"]'));
  }
  target?.focus?.();
};
