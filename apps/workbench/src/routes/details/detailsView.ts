import { renderSharedDetailsView } from '@openwebclient/app-kit/views';
import { buildWorkbenchItemDetails } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Hydrates `<sbc-content-details>` or a clean "Title not found" state for `/details/:id`. */
export const renderDetailsView = (ctx: WorkbenchViewRenderContext): void => {
  const detailsEl = ctx.els.detailsEl;
  if (!detailsEl) return;

  const id =
    ctx.params['id'] ??
    (ctx.route.startsWith('/details/') ? decodeURIComponent(ctx.route.slice('/details/'.length)) : '');
  const host = ctx.els.panels.find((panel) => panel.dataset['panel'] === 'details') ?? detailsEl.parentElement ?? null;

  renderSharedDetailsView({
    host,
    detailsEl,
    items: ctx.activeItems,
    routeId: id,
    isInWatchlist: (item) => ctx.savedWatchlist.some((entry) => entry.id === item.id),
    buildItemDetails: (item, isSaved) => buildWorkbenchItemDetails(item, isSaved, ctx.getActiveSeasonId(item.id)),
  });
};
