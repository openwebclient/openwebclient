import {
  asInteractiveElement, bindRovingFocusRow, isElementDisabled, isKeyboardEventLike,
  resolveEventOrigin, setControlDisabled, setElementHidden,
} from '@openwebclient/ui-kit/dom-utils';
import {
  formatEpisodeBadge, formatNextEpisodeCountdown, itemKeyFor, renderNextEpisodeCardMarkup,
} from './nextEpisodeMarkup.ts';
import type { NextEpisodeState, NextEpisodeViewActions } from './types.ts';

export {
  formatEpisodeBadge, formatNextEpisodeCountdown, renderNextEpisodeCardMarkup,
} from './nextEpisodeMarkup.ts';

const syncText = (container: ParentNode, selector: string, value: string): void => {
  const el = container.querySelector(selector);
  if (el) el.textContent = value;
};

/** Renders or incrementally updates the next-episode card inside a container without dropping focus. */
export const updateNextEpisodeView = (
  container: HTMLElement | ShadowRoot | null | undefined,
  state: NextEpisodeState,
): void => {
  if (!container) return;
  const active = Boolean(state.visible && state.item);

  if ('setAttribute' in container) {
    setElementHidden(container, !active);
    container.setAttribute('aria-hidden', active ? 'false' : 'true');
  }

  const key = itemKeyFor(state.item);
  const existing = container.querySelector('[data-next-episode-card]');
  if (!existing || existing.getAttribute('data-item-key') !== key) {
    container.innerHTML = renderNextEpisodeCardMarkup(state);
  }

  const card = container.querySelector('[data-next-episode-card]');
  if (card) {
    setElementHidden(card, !active);
    card.setAttribute('aria-hidden', active ? 'false' : 'true');
    card.setAttribute('data-active', active ? 'true' : 'false');
  }

  syncText(container, '[data-next-episode-countdown]', formatNextEpisodeCountdown(state));
  syncText(container, '[data-next-episode-title]', state.item?.title ?? '');
  syncText(container, '[data-next-episode-badge]', formatEpisodeBadge(state.item));
  syncText(container, '[data-next-episode-series]', state.item?.seriesTitle?.trim() ?? '');

  for (const btn of Array.from(container.querySelectorAll('button[data-next-episode-action]'))) {
    setControlDisabled(btn, !active);
  }
};

/** Focuses the primary `Play Next` action button when enabled and returns whether focus moved. */
export const focusNextEpisodePrimaryAction = (container: ParentNode | null | undefined): boolean => {
  const btn = asInteractiveElement(container?.querySelector('button[data-next-episode-action="play-next"]'));
  if (!btn || isElementDisabled(btn) || typeof btn.focus !== 'function') return false;
  btn.focus();
  return true;
};

/** Binds action button clicks, `Escape` dismissal, and horizontal LRUD roving focus; returns cleanup. */
export const bindNextEpisodeView = (
  container: HTMLElement | null | undefined,
  actions: NextEpisodeViewActions,
): () => void => {
  if (!container || typeof container.addEventListener !== 'function') return () => {};

  const unbindRoving = bindRovingFocusRow(container, 'button[data-next-episode-action]', {
    orientation: 'horizontal', wrap: true,
  });

  const onClick = (event: Event): void => {
    const origin = resolveEventOrigin(event);
    if (!origin || isElementDisabled(origin)) return;

    const action = origin.getAttribute?.('data-next-episode-action');
    if (action === 'play-next') actions.onPlayNext();
    else if (action === 'cancel') actions.onCancel();
    else if (action === 'replay') actions.onReplay();
  };

  const onKeyDown = (event: Event): void => {
    if (!isKeyboardEventLike(event) || event.defaultPrevented || event.key !== 'Escape') return;
    event.preventDefault?.();
    actions.onCancel();
  };

  container.addEventListener('click', onClick);
  container.addEventListener('keydown', onKeyDown);

  return () => {
    unbindRoving();
    container.removeEventListener('click', onClick);
    container.removeEventListener('keydown', onKeyDown);
  };
};
