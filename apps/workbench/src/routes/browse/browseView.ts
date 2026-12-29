import { renderSharedBrowseView } from '@openwebclient/app-kit/views';
import { buildWorkbenchLoadItems } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Delegates `/browse` filter pills, load-test scale controls, and `<sbc-recycler-rail>` to `@openwebclient/app-kit/views`. */
export const renderBrowseView = (ctx: WorkbenchViewRenderContext): void => {
  renderSharedBrowseView({
    browseEl: ctx.els.browseEl,
    filtersEl: ctx.els.browseFiltersEl,
    scaleEl: ctx.els.browseScaleEl,
    activeCategory: ctx.activeCategory,
    activeScale: ctx.activeScale,
    baseItems: ctx.activeItems,
    buildScaledItems: buildWorkbenchLoadItems,
    matchesCategory: (item, category) => item.category === category,
  });
};
