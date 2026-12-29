import { renderSharedWatchlistView } from '@openwebclient/app-kit/views';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Toggles the `/watchlist` empty card and updates `<sbc-carousel>` with saved titles. */
export const renderWatchlistView = (ctx: WorkbenchViewRenderContext): void => {
  renderSharedWatchlistView({
    watchlistEl: ctx.els.watchlistEl,
    emptyEl: ctx.els.watchlistEmptyEl,
    items: ctx.savedWatchlist,
  });
};
