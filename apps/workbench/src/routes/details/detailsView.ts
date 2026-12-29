import { buildWorkbenchItemDetails } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Hydrates `<sbc-content-details>` for `/details/:id` item pages. */
export const renderDetailsView = (ctx: WorkbenchViewRenderContext): void => {
  const detailsEl = ctx.els.detailsEl;
  if (!detailsEl) return;

  const id =
    ctx.params['id'] ??
    (ctx.route.startsWith('/details/') ? decodeURIComponent(ctx.route.slice('/details/'.length)) : '');
  const target = ctx.activeItems.find((e) => e.id === id) ?? ctx.activeItems[0];
  if (!target) return;

  const isSaved = ctx.savedWatchlist.some((e) => e.id === target.id);
  detailsEl.inWatchlist = isSaved;
  detailsEl.item = buildWorkbenchItemDetails(target, isSaved, ctx.getActiveSeasonId(target.id));
};
