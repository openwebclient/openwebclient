import type { MediaChapter, ReaderFormat, ReaderPageDescriptor, ReadingDirection } from '@openwebclient/data-types/media';

/** Structural catalog item shape accepted by `resolveReadableCatalogItem` and `resolveAdjacentChapter`. */
export interface ReadableCatalogItemLike {
  readonly id: string;
  readonly title: string;
  readonly kind?: string | undefined;
  readonly category?: string | undefined;
  readonly seriesId?: string | undefined;
  readonly parentId?: string | undefined;
  readonly seriesName?: string | undefined;
  readonly chapterNumber?: number | undefined;
  readonly readingDirection?: ReadingDirection | undefined;
  readonly format?: ReaderFormat | undefined;
  readonly license?: string | undefined;
  readonly attribution?: string | undefined;
  readonly imageUrl?: string | undefined;
  readonly posterUrl?: string | undefined;
  readonly backdropUrl?: string | undefined;
  readonly synopsis?: string | undefined;
  readonly rating?: string | undefined;
  readonly year?: number | null | undefined;
  readonly durationLabel?: string | undefined;
  readonly pages?: ReadonlyArray<ReaderPageDescriptor> | undefined;
  readonly chapters?: ReadonlyArray<MediaChapter> | undefined;
}

/** Canonical curated genre filter option tuple `[categoryId, label]`. */
export type CatalogFilterOption = readonly [string, string];

/** Normalized catalog media category bucket identifier. */
export type CatalogCategoryId =
  | 'anime'
  | 'combat'
  | 'scifi'
  | 'noir'
  | 'documentary'
  | 'music'
  | 'sports'
  | 'live';

/** Canonical normalized playback stream container format. */
export type CatalogStreamFormat = 'dash' | 'hls' | 'direct';

/** Structural collection entry emitted for `<sbc-content-details contentKind="collection">`. */
export interface CollectionCardPayload {
  readonly id: string;
  readonly title: string;
  readonly kind?: string;
  readonly year?: number | string | null;
  readonly rating?: string;
  readonly durationLabel?: string;
  readonly posterUrl?: string;
  readonly backdropUrl?: string;
  readonly [key: string]: unknown;
}

/** Structural input accepted by `buildCollectionDetailsPayload`. */
export interface CollectionDetailsInput {
  readonly id: string;
  readonly title: string;
  readonly synopsis?: string;
  readonly genres?: ReadonlyArray<string>;
  readonly breadcrumbs?: ReadonlyArray<{ readonly label: string; readonly path?: string }>;
  readonly items: ReadonlyArray<CollectionCardPayload>;
}

/** Structural `<sbc-content-details>` collection view model returned by `buildCollectionDetailsPayload`. */
export interface CollectionDetailsPayload {
  readonly id: string;
  readonly title: string;
  readonly contentKind: 'collection';
  readonly synopsis: string;
  readonly genres: ReadonlyArray<string>;
  readonly breadcrumbs: ReadonlyArray<{ readonly label: string; readonly path?: string }>;
  readonly collectionItems: ReadonlyArray<CollectionCardPayload>;
  readonly posterUrl?: string;
  readonly backdropUrl?: string;
  readonly [key: string]: unknown;
}

/** Structural catalog item input accepted by `buildCatalogItemDetails` and `buildCatalogCollectionDetails`. */
export interface CatalogItemInput extends Readonly<Record<string, unknown>> {
  readonly id: string;
  readonly title: string;
  readonly kind: string;
  readonly category: string;
  readonly rating?: string;
  readonly year?: number | string | null;
  readonly durationLabel?: string;
  readonly synopsis?: string;
  readonly posterUrl?: string;
  readonly backdropUrl?: string;
  readonly isLive?: boolean;
  readonly progressPct?: number;
}

/** Options controlling category labels and library path prefixes in `buildCatalogItemDetails`. */
export interface CatalogItemDetailsOptions {
  readonly categoryLabels?: Readonly<Record<string, string>>;
  readonly defaultCategoryLabel?: string;
  readonly libraryPathPrefix?: string;
  readonly activeSeasonId?: string;
}

/** Options controlling category labels and browse path in `buildCatalogCollectionDetails`. */
export interface CatalogCollectionDetailsOptions {
  readonly categoryLabels?: Readonly<Record<string, string>>;
  readonly defaultCategoryLabel?: string;
  readonly browsePath?: string;
}

/** Structural `<sbc-content-details>` item view model returned by `buildCatalogItemDetails`. */
export interface CatalogItemDetailsPayload {
  id: string;
  title: string;
  kind?: string;
  contentKind: 'movie' | 'series' | 'live';
  rating?: string;
  year?: number | string | null;
  durationLabel?: string;
  synopsis?: string;
  posterUrl?: string;
  backdropUrl?: string;
  inWatchlist: boolean;
  breadcrumbs: ReadonlyArray<{ readonly label: string; readonly path?: string }>;
  seasons?: { readonly id: string; readonly title: string }[];
  episodes?: {
    id: string;
    title: string;
    seasonId?: string;
    episodeNumber?: number;
    durationLabel?: string;
    durationSec?: number;
    watched?: boolean;
    progressPct?: number;
    streamUrl?: string;
    streamFormat?: string;
    [key: string]: unknown;
  }[];
  activeSeasonId?: string;
  liveChannelName?: string;
  liveSchedule?: ReadonlyArray<{ readonly timeLabel: string; readonly title: string }>;
  [key: string]: unknown;
}
