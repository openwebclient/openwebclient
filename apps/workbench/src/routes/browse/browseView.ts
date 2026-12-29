import { buildWorkbenchLoadItems } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/browse` filter pills, load-test scale controls, and `<sbc-recycler-rail>`. */
export const renderBrowseView = (ctx: WorkbenchViewRenderContext): void => {
  const { els, activeItems, activeCategory, activeScale } = ctx;
  els.browseFiltersEl
    ?.querySelectorAll<HTMLButtonElement>('button[data-category]')
    .forEach((b) => b.classList.toggle('active', b.dataset['category'] === activeCategory));
  els.browseScaleEl
    ?.querySelectorAll<HTMLButtonElement>('button[data-scale]')
    .forEach((b) => b.classList.toggle('active', Number(b.dataset['scale']) === activeScale));

  if (!els.browseEl) return;
  const pool = activeScale > activeItems.length ? buildWorkbenchLoadItems(activeScale) : activeItems;
  const filtered = activeCategory === 'all' ? pool : pool.filter((i) => i.category === activeCategory);
  els.browseEl.titleText =
    activeCategory === 'all'
      ? `All Open-Source Titles (${filtered.length})`
      : `${activeCategory.toUpperCase()} (${filtered.length})`;
  els.browseEl.items = filtered;
};
