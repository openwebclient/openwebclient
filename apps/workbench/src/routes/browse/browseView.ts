import {
  CATALOG_GENRE_FILTERS,
  CATALOG_LOAD_TEST_SCALES,
} from '@openwebclient/app-kit/catalog';
import { renderSharedBrowseView } from '@openwebclient/app-kit/views/catalog';
import { ensureSharedChildEl, renderSharedPanelHeader } from '@openwebclient/app-kit/views/dom';
import type { SbcRecyclerRail } from '@openwebclient/ui-recycler';
import { appendWorkbenchLoadClones } from '../../features/catalog/index.ts';
import {
  WORKBENCH_DATA_ATTR,
  WORKBENCH_ELEMENT_ID,
  type WorkbenchViewRenderContext,
} from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

const pillsHtml = (
  items: ReadonlyArray<readonly [string | number, string]>,
  attr: string,
  active: string,
): string =>
  items
    .map(
      ([v, l]) =>
        `<button type="button" class="sbc-action-pill filter-pill${String(v) === active ? ' active' : ''}" ${attr}="${v}" data-focusable="true">${l}</button>`,
    )
    .join('');

/** Renders the `/browse` catalog filter and virtualized `<sbc-recycler-rail>` view. */
export const renderBrowseView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(
    host,
    'Browse Full Open-Source Catalog',
    'Filter titles by genre or benchmark virtualized <sbc-recycler-rail> load-test modes.',
  );

  const filtersEl = ensureSharedChildEl(host, `#${WORKBENCH_ELEMENT_ID.BROWSE_FILTERS}`, 'div', (el) => {
    el.id = WORKBENCH_ELEMENT_ID.BROWSE_FILTERS;
    el.className = 'filter-row';
    el.setAttribute('role', 'radiogroup');
    el.setAttribute('aria-label', 'Filter catalog by genre');
    el.innerHTML = pillsHtml(CATALOG_GENRE_FILTERS, WORKBENCH_DATA_ATTR.CATEGORY, ctx.activeCategory);
  });

  const scaleEl = ensureSharedChildEl(host, `#${WORKBENCH_ELEMENT_ID.BROWSE_SCALE}`, 'div', (el) => {
    el.id = WORKBENCH_ELEMENT_ID.BROWSE_SCALE;
    el.className = 'filter-row';
    el.setAttribute('role', 'radiogroup');
    el.setAttribute('aria-label', 'Catalog load-test scale');
    el.innerHTML = pillsHtml(CATALOG_LOAD_TEST_SCALES, WORKBENCH_DATA_ATTR.SCALE, String(ctx.activeScale));
  });

  const browseEl = ensureSharedChildEl<SbcRecyclerRail>(host, '#browse-carousel', SBC_TAGS.RECYCLER_RAIL, (el) => {
    el.id = 'browse-carousel';
    el.setAttribute('title', 'Filtered Catalog');
  });

  renderSharedBrowseView({
    browseEl,
    filtersEl,
    scaleEl,
    activeCategory: ctx.activeCategory,
    activeScale: ctx.activeScale,
    baseItems: ctx.activeItems,
    buildScaledItems: (scale, base) => appendWorkbenchLoadClones(base ?? ctx.activeItems, scale),
    matchesCategory: (item, cat) => item.category === cat,
  });
};
