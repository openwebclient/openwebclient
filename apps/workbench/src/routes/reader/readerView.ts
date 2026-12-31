import { renderSharedReaderView } from '@openwebclient/app-kit/reader';
import { ensureSharedChildEl } from '@openwebclient/app-kit/views/dom';
import { COMIC_CATALOG_ITEMS } from '@openwebclient/backend-mock';
import type { SbcBookReader } from '@openwebclient/ui-reader';
import { resolveWorkbenchCatalogPool } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Renders the `/reader` comic and book reader view. */
export const renderReaderView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  const bookReaderEl = ensureSharedChildEl<SbcBookReader>(host, '#book-reader', SBC_TAGS.BOOK_READER, (el) => {
    el.id = 'book-reader';
  });

  const fallbackChapterId = COMIC_CATALOG_ITEMS.find((c) => c.kind === 'ComicChapter')?.id;
  renderSharedReaderView({
    route: ctx.route,
    params: ctx.params,
    bookReaderEl,
    router: ctx.router,
    items: resolveWorkbenchCatalogPool(ctx.activeItems),
    activeComicId: ctx.activeComicId,
    ...(fallbackChapterId !== undefined ? { fallbackChapterId } : {}),
  });
};
