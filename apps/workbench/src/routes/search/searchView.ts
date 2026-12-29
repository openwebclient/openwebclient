import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Filters the active catalog and updates `<sbc-search-view>` for `/search`. */
export const renderSearchView = (ctx: WorkbenchViewRenderContext): void => {
  const searchViewEl = ctx.els.searchViewEl;
  if (!searchViewEl) return;

  const q = ctx.searchQuery.trim().toLowerCase();
  searchViewEl.showVirtualKeyboard = ctx.requiresVirtualKeyboard;
  searchViewEl.query = ctx.searchQuery;
  searchViewEl.results = q
    ? ctx.activeItems.filter((i) => `${i.title} ${i.kind} ${i.category} ${i.synopsis}`.toLowerCase().includes(q))
    : [...ctx.activeItems];
};
