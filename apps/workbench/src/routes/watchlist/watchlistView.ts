import { renderSharedWatchlistView } from '@openwebclient/app-kit/views/catalog';
import { ensureSharedChildEl, renderSharedPanelHeader } from '@openwebclient/app-kit/views/dom';
import type { SbcCarousel } from '@openwebclient/ui-catalog';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Renders the `/watchlist` saved titles view. */
export const renderWatchlistView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(host, 'My List', 'Titles you save via "+ My List" on the Home hero appear here immediately.');

  const emptyEl = ensureSharedChildEl(host, '#watchlist-empty', 'div', (el) => {
    el.id = 'watchlist-empty';
    el.className = 'empty-card';
    el.innerHTML = 'Your list is empty. Go to <strong>Home</strong> and click <strong>+ My List</strong> to add a title.';
  });

  const watchlistEl = ensureSharedChildEl<SbcCarousel>(host, '#watchlist-carousel', SBC_TAGS.CAROUSEL, (el) => {
    el.id = 'watchlist-carousel';
    el.setAttribute('title', 'Saved Titles');
  });
  renderSharedWatchlistView({ watchlistEl, emptyEl, items: ctx.savedWatchlist });
};
