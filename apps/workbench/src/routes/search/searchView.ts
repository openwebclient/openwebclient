import { renderSharedSearchView } from '@openwebclient/app-kit/views';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Filters the active catalog and updates `<sbc-search-view>` for `/search`. */
export const renderSearchView = (ctx: WorkbenchViewRenderContext): void => {
  renderSharedSearchView({
    searchViewEl: ctx.els.searchViewEl,
    query: ctx.searchQuery,
    showVirtualKeyboard: ctx.requiresVirtualKeyboard,
    items: ctx.activeItems,
  });
};
