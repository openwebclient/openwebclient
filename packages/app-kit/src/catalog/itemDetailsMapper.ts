import { CATALOG_CATEGORY_LABELS } from './catalogGenres.ts';
import {
  buildSeriesEpisodes,
  readRawEpisodes,
  readRawSeasons,
  type CatalogSeasonLike,
} from './seriesMetadata.ts';
import type {
  CatalogCollectionDetailsOptions,
  CatalogItemDetailsOptions,
  CatalogItemDetailsPayload,
  CatalogItemInput,
  CollectionDetailsPayload,
} from './types.ts';

const lookupCategoryLabel = (
  categoryLabels: Readonly<Record<string, string>> | undefined,
  key: string,
): string | undefined => {
  const source: Record<string, string> = categoryLabels
    ? { ...categoryLabels }
    : { ...CATALOG_CATEGORY_LABELS };
  return Object.prototype.hasOwnProperty.call(source, key) ? source[key] : undefined;
};

/** Builds a dedicated movie, series, or live broadcast `<sbc-content-details>` payload with breadcrumbs. */
export const buildCatalogItemDetails = (
  item: CatalogItemInput,
  inWatchlist: boolean,
  options?: CatalogItemDetailsOptions | string,
): CatalogItemDetailsPayload => {
  const opts: CatalogItemDetailsOptions =
    typeof options === 'string' ? { activeSeasonId: options } : (options ?? {});
  const catLabel = lookupCategoryLabel(opts.categoryLabels, item.category) ?? opts.defaultCategoryLabel ?? 'Catalog';
  const libraryPrefix = opts.libraryPathPrefix ?? '/library/';
  const upperKind = item.kind.toUpperCase();
  const isSeries = upperKind.includes('SERIES') || upperKind.includes('ANIME') || upperKind.includes('OVA');
  const isLive = Boolean(item.isLive) || upperKind.includes('LIVE');

  const base: CatalogItemDetailsPayload = {
    id: item.id,
    title: item.title,
    kind: item.kind,
    contentKind: isLive ? 'live' : isSeries ? 'series' : 'movie',
    ...(item.rating !== undefined ? { rating: item.rating } : {}),
    ...(item.year !== undefined ? { year: item.year } : {}),
    ...(item.durationLabel !== undefined ? { durationLabel: item.durationLabel } : {}),
    ...(item.synopsis !== undefined ? { synopsis: item.synopsis } : {}),
    ...(item.posterUrl !== undefined ? { posterUrl: item.posterUrl } : {}),
    ...(item.backdropUrl !== undefined ? { backdropUrl: item.backdropUrl } : {}),
    inWatchlist,
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: catLabel, path: `${libraryPrefix}${item.category}` },
      { label: item.title },
    ],
  };

  if (isSeries) {
    const rawSeasons = readRawSeasons(item);
    const rawEpisodes = readRawEpisodes(item);
    const seasons: CatalogSeasonLike[] = rawSeasons.length > 0 ? rawSeasons : [{ id: 's1', title: 'Season 1' }];
    base.seasons = seasons;
    base.episodes = rawEpisodes.length > 0 ? rawEpisodes : buildSeriesEpisodes(item);

    const selected = opts.activeSeasonId && seasons.some((season) => season.id === opts.activeSeasonId)
      ? opts.activeSeasonId
      : seasons[0]?.id;
    if (selected !== undefined) base.activeSeasonId = selected;
  } else if (isLive) {
    base.liveChannelName = item.title;
    base.liveSchedule = [
      { timeLabel: 'NOW', title: `${item.title} — Live Global Feed` },
      { timeLabel: '+30m', title: 'Engineering & Open Media Spotlight' },
      { timeLabel: '+60m', title: 'Continuous 24/7 Broadcast Stream' },
    ];
  }

  return base;
};

/** Builds a titled library collection `<sbc-content-details>` payload showing all matching titles. */
export const buildCatalogCollectionDetails = (
  category: string,
  allItems: ReadonlyArray<CatalogItemInput>,
  options: CatalogCollectionDetailsOptions = {},
): CollectionDetailsPayload => {
  const normalized = category.toLowerCase();
  const matches = normalized === 'all' ? allItems : allItems.filter((item) => item.category === normalized);
  const title =
    lookupCategoryLabel(options.categoryLabels, normalized) ??
    options.defaultCategoryLabel ??
    `${category.toUpperCase()} Collection`;
  const lead = matches[0];

  return {
    id: `collection-${normalized}`,
    title,
    contentKind: 'collection',
    synopsis: `Browse all ${matches.length} curated open-source titles in ${title}. Select any title card to open its full details page or start playback immediately.`,
    ...(lead?.posterUrl !== undefined ? { posterUrl: lead.posterUrl } : {}),
    ...(lead?.backdropUrl !== undefined ? { backdropUrl: lead.backdropUrl } : {}),
    genres: [title],
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: 'Browse Catalog', path: options.browsePath ?? '/browse' },
      { label: title },
    ],
    collectionItems: matches.map((entry) => ({
      id: entry.id,
      title: entry.title,
      kind: entry.kind,
      ...(entry.year !== undefined ? { year: entry.year } : {}),
      ...(entry.rating !== undefined ? { rating: entry.rating } : {}),
      ...(entry.durationLabel !== undefined ? { durationLabel: entry.durationLabel } : {}),
      ...(entry.posterUrl !== undefined ? { posterUrl: entry.posterUrl } : {}),
      ...(entry.backdropUrl !== undefined ? { backdropUrl: entry.backdropUrl } : {}),
    })),
  };
};
