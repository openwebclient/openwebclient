import { renderSharedReaderView } from '@openwebclient/app-kit/reader';
import { COMIC_CATALOG_ITEMS } from '@openwebclient/backend-mock';
import { resolveWorkbenchCatalogPool } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Thin adapter delegating `/reader` and `/reader/:id` hydration to `@openwebclient/app-kit/reader`. */
export const renderReaderView = (ctx: WorkbenchViewRenderContext): void => {
  const fallbackChapterId = COMIC_CATALOG_ITEMS.find((c) => c.kind === 'ComicChapter')?.id;
  renderSharedReaderView({
    route: ctx.route,
    params: ctx.params,
    bookReaderEl: ctx.els.bookReaderEl,
    router: ctx.router,
    items: resolveWorkbenchCatalogPool(ctx.activeItems),
    activeComicId: ctx.activeComicId,
    ...(fallbackChapterId !== undefined ? { fallbackChapterId } : {}),
  });
};
