import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Toggles the `/watchlist` empty card and updates `<sbc-carousel>` with saved titles. */
export const renderWatchlistView = (ctx: WorkbenchViewRenderContext): void => {
  if (ctx.els.watchlistEmptyEl) ctx.els.watchlistEmptyEl.hidden = ctx.savedWatchlist.length > 0;
  if (ctx.els.watchlistEl) {
    ctx.els.watchlistEl.hidden = ctx.savedWatchlist.length === 0;
    ctx.els.watchlistEl.items = [...ctx.savedWatchlist];
  }
};
