import { renderComicsPanel } from '../panels/workbenchPanelHelpers.ts';
import type { WorkbenchViewRenderContext } from './types.ts';

/** Renders the `/comics` volume picker pills and `<sbc-book-reader>` surface. */
export function renderComicsView(ctx: WorkbenchViewRenderContext): void {
  renderComicsPanel(ctx.els.comicPickerEl, ctx.els.bookReaderEl, ctx.activeComicId);
}
