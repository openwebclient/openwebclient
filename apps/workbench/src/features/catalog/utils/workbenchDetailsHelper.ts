import {
  buildCatalogCollectionDetails,
  buildCatalogItemDetails,
  buildReadableSeriesDetails,
  isReadableCatalogKind,
  type CatalogItemInput,
  type ReadableCatalogItemLike,
} from '@openwebclient/app-kit/catalog';
import { COMIC_CATALOG_ITEMS } from '@openwebclient/backend-mock';
import type { ContentDetailsItem } from '@openwebclient/ui-catalog';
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
  comics: 'Comics & Manga',
});

/** Merges active backend items with first-class Comic & Manga series/chapter items. */
export const resolveWorkbenchCatalogPool = (
  activeItems: ReadonlyArray<WorkbenchSampleItem>,
): ReadonlyArray<WorkbenchSampleItem | ReadableCatalogItemLike> => {
  const seen = new Set(activeItems.map((i) => i.id));
  const extras = COMIC_CATALOG_ITEMS.filter((c) => !seen.has(c.id));
  return [...activeItems, ...extras];
};

const toCatalogInput = (item: WorkbenchSampleItem | ReadableCatalogItemLike): CatalogItemInput => {
  const isLive = Reflect.get(item, 'isLive');
  const seasons = Reflect.get(item, 'seasons');
  const episodes = Reflect.get(item, 'episodes');

  return {
    id: item.id,
    title: item.title,
    kind: item.kind ?? 'MOVIE',
    category: item.category ?? 'anime',
    ...(item.rating !== undefined ? { rating: item.rating } : {}),
    ...(item.year !== undefined ? { year: item.year } : {}),
    ...(item.durationLabel !== undefined ? { durationLabel: item.durationLabel } : {}),
    ...(item.synopsis !== undefined ? { synopsis: item.synopsis } : {}),
    ...(item.posterUrl !== undefined ? { posterUrl: item.posterUrl } : {}),
    ...(item.backdropUrl !== undefined ? { backdropUrl: item.backdropUrl } : {}),
    ...(typeof isLive === 'boolean' ? { isLive } : {}),
    ...(Array.isArray(seasons) ? { seasons } : {}),
    ...(Array.isArray(episodes) ? { episodes } : {}),
  };
};

/** Builds a dedicated movie, series, comic series, or live broadcast `<sbc-content-details>` payload. */
export const buildWorkbenchItemDetails = (
  item: WorkbenchSampleItem | ReadableCatalogItemLike,
  inWatchlist: boolean,
  activeSeasonId?: string,
  allItems: ReadonlyArray<WorkbenchSampleItem | ReadableCatalogItemLike> = COMIC_CATALOG_ITEMS,
): ContentDetailsItem => {
  if (isReadableCatalogKind(item.kind) || item.category === 'comics') {
    return buildReadableSeriesDetails(item, allItems, inWatchlist);
  }
  return buildCatalogItemDetails(
    toCatalogInput(item),
    inWatchlist,
    {
      categoryLabels: CATEGORY_LABELS,
      defaultCategoryLabel: 'Catalog',
      libraryPathPrefix: '/library/',
      ...(activeSeasonId !== undefined ? { activeSeasonId } : {}),
    },
  );
};

/** Builds a titled library collection `<sbc-content-details>` page showing all matching titles. */
export const buildWorkbenchCollectionDetails = (
  category: string,
  allItems: ReadonlyArray<WorkbenchSampleItem>,
): ContentDetailsItem =>
  buildCatalogCollectionDetails(category, allItems, {
    categoryLabels: CATEGORY_LABELS,
    browsePath: '/browse',
  });
