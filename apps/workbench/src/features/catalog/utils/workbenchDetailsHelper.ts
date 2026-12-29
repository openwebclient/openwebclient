import {
  buildCatalogCollectionDetails,
  buildCatalogItemDetails,
} from '@openwebclient/app-kit/catalog';
import type { ContentDetailsItem } from '#src/index.js';
import type { WorkbenchSampleItem } from '../../../shared/index.ts';

const CATEGORY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  anime: 'Open Anime & Classic Animation',
  combat: 'Classic Boxing & Combat Sports',
  scifi: 'Sci-Fi & Cyberpunk Cinema',
  noir: 'Classic Cinema & Film Noir',
  documentary: 'Space, Science & Nature Documentaries',
  music: 'Concerts & Music',
  sports: 'Sports Arena',
  live: 'Live Broadcasts',
});

/** Builds a dedicated movie, series, or live broadcast `<sbc-content-details>` payload with breadcrumbs. */
export const buildWorkbenchItemDetails = (
  item: WorkbenchSampleItem,
  inWatchlist: boolean,
  activeSeasonId?: string,
): ContentDetailsItem =>
  buildCatalogItemDetails(item, inWatchlist, {
    categoryLabels: CATEGORY_LABELS,
    defaultCategoryLabel: 'Catalog',
    libraryPathPrefix: '/library/',
    ...(activeSeasonId !== undefined ? { activeSeasonId } : {}),
  });

/** Builds a titled library collection `<sbc-content-details>` page showing all matching titles. */
export const buildWorkbenchCollectionDetails = (
  category: string,
  allItems: ReadonlyArray<WorkbenchSampleItem>,
): ContentDetailsItem =>
  buildCatalogCollectionDetails(category, allItems, {
    categoryLabels: CATEGORY_LABELS,
    browsePath: '/browse',
  });
