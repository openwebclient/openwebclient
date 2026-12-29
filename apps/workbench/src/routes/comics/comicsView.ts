import { renderSharedComicsView } from '@openwebclient/app-kit/reader';
import { COMIC_SERIES_ITEMS } from '@openwebclient/backend-mock';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Thin adapter delegating `/comics` Series Catalog Hub rendering to `@openwebclient/app-kit/reader`. */
export const renderComicsView = (ctx: WorkbenchViewRenderContext): void => {
  renderSharedComicsView({
    comicPickerEl: ctx.els.comicPickerEl,
    seriesItems: COMIC_SERIES_ITEMS,
    activeComicId: ctx.activeComicId,
  });
};
