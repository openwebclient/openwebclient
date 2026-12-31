import { renderSharedLibraryView } from '@openwebclient/app-kit/views/details';
import { ensureSharedChildEl } from '@openwebclient/app-kit/views/dom';
import type { SbcContentDetails } from '@openwebclient/ui-catalog';
import { buildWorkbenchCollectionDetails } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Renders the `/library` category collection details view. */
export const renderLibraryView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  const libraryEl = ensureSharedChildEl<SbcContentDetails>(host, '#library-details', SBC_TAGS.CONTENT_DETAILS, (el) => {
    el.id = 'library-details';
  });
  const category = ctx.params['id'] ?? ctx.params['category'] ?? 'all';
  renderSharedLibraryView({
    libraryEl,
    category: category || 'all',
    buildCollectionDetails: (cat) => buildWorkbenchCollectionDetails(cat, ctx.activeItems),
  });
};
