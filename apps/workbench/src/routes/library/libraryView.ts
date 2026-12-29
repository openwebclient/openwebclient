import { buildWorkbenchCollectionDetails } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Hydrates the dedicated `/library/:category` collection `<sbc-content-details>` panel. */
export const renderLibraryView = (ctx: WorkbenchViewRenderContext): void => {
  const libraryEl = ctx.els.libraryDetailsEl;
  if (!libraryEl) return;

  const category =
    ctx.params['category'] ??
    (ctx.route.startsWith('/library/') ? decodeURIComponent(ctx.route.slice('/library/'.length)) : 'all');
  libraryEl.item = buildWorkbenchCollectionDetails(category || 'all', ctx.activeItems);
};
