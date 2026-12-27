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
}
