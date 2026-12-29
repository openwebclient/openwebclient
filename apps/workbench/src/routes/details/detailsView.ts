import { ensureSharedChildEl, renderSharedDetailsView } from '@openwebclient/app-kit/views';
import type { SbcContentDetails } from '@openwebclient/ui-catalog';
import { buildWorkbenchItemDetails, resolveWorkbenchCatalogPool } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Hydrates `<sbc-content-details>` or a clean "Title not found" state for `/details/:id`. */
export const renderDetailsView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;

  const id =
    ctx.params['id'] ??
    (ctx.route.startsWith('/details/') ? decodeURIComponent(ctx.route.slice('/details/'.length)) : '');
  const pool = resolveWorkbenchCatalogPool(ctx.activeItems);
  const detailsEl = ensureSharedChildEl<SbcContentDetails>(
    host,
    '#content-details, sbc-content-details',
    'sbc-content-details',
    (el) => { el.id = 'content-details'; },
  );

  renderSharedDetailsView({
    host,
    detailsEl,
    items: pool,
    routeId: id,
    isInWatchlist: (item) => ctx.savedWatchlist.some((entry) => entry.id === item.id),
    buildItemDetails: (item, isSaved) => buildWorkbenchItemDetails(item, isSaved, ctx.getActiveSeasonId(item.id), pool),
  });
};
