import { renderSharedSearchView } from '@openwebclient/app-kit/views/catalog';
import { ensureSharedChildEl, renderSharedPanelHeader } from '@openwebclient/app-kit/views/dom';
import type { SbcSearchView } from '@openwebclient/ui-catalog';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Renders the `/search` catalog search and optional virtual keyboard view. */
export const renderSearchView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(
    host,
    'Search Catalog',
    'Try searching "Sintel", "Joe Louis", "Boxing", "Grappling", "Steel", "Fleischer", or "Bunny".',
  );

  const searchViewEl = ensureSharedChildEl<SbcSearchView>(host, '#search-view', SBC_TAGS.SEARCH_VIEW, (el) => {
    el.id = 'search-view';
  });
  renderSharedSearchView({
    searchViewEl,
    query: ctx.searchQuery,
    showVirtualKeyboard: ctx.requiresVirtualKeyboard,
    items: ctx.activeItems,
  });
};
