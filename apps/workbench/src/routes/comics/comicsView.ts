import { renderSharedComicsView } from '@openwebclient/app-kit/reader';
import { ensureSharedChildEl, renderSharedPanelHeader } from '@openwebclient/app-kit/views/dom';
import { COMIC_SERIES_ITEMS } from '@openwebclient/backend-mock';
import { WORKBENCH_ELEMENT_ID, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/comics` series catalog picker view. */
export const renderComicsView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(
    host,
    'Comics & Manga',
    'Browse copyright-safe & public-domain webcomics, Golden Age issues, and right-to-left (RTL) manga series.',
  );

  const comicPickerEl = ensureSharedChildEl(host, `#${WORKBENCH_ELEMENT_ID.COMIC_PICKER}`, 'div', (el) => {
    el.id = WORKBENCH_ELEMENT_ID.COMIC_PICKER;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Comics and Manga series catalog');
  });
  renderSharedComicsView({ comicPickerEl, seriesItems: COMIC_SERIES_ITEMS, activeComicId: ctx.activeComicId });
};
