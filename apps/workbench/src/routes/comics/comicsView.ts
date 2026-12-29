import { renderComicsPanel } from '../../features/comics/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/comics` volume picker pills and `<sbc-book-reader>` surface. */
export const renderComicsView = (ctx: WorkbenchViewRenderContext): void => {
  renderComicsPanel(ctx.els.comicPickerEl, ctx.els.bookReaderEl, ctx.activeComicId);
};
