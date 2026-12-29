import { renderSharedLibraryView } from '@openwebclient/app-kit/views';
import { buildWorkbenchCollectionDetails } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Hydrates the dedicated `/library/:category` collection `<sbc-content-details>` panel. */
export const renderLibraryView = (ctx: WorkbenchViewRenderContext): void => {
  const category =
    ctx.params['category'] ??
    (ctx.route.startsWith('/library/') ? decodeURIComponent(ctx.route.slice('/library/'.length)) : 'all');

  renderSharedLibraryView({
    libraryEl: ctx.els.libraryDetailsEl,
    category: category || 'all',
    buildCollectionDetails: (cat) => buildWorkbenchCollectionDetails(cat, ctx.activeItems),
  });
};
