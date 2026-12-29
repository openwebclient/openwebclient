import type { CollectionCardPayload, CollectionDetailsInput, CollectionDetailsPayload } from './types.ts';

/** Formats a concise duration label (`LIVE` or `<N>m`) from numeric duration fields when `durationLabel` is absent. */
export const formatCatalogDurationLabel = (entry: {
  readonly durationLabel?: unknown;
  readonly isLive?: unknown;
  readonly durationSec?: unknown;
}): string | undefined => {
  if (typeof entry.durationLabel === 'string' && entry.durationLabel) return entry.durationLabel;
  if (Boolean(entry.isLive)) return 'LIVE';
  if (typeof entry.durationSec === 'number' && Number.isFinite(entry.durationSec) && entry.durationSec > 0) {
    return `${Math.max(1, Math.round(entry.durationSec / 60))}m`;
  }
  return undefined;
};

/** Normalizes a collection/library payload with lead artwork, default synopsis, and breadcrumbs. */
export const buildCollectionDetailsPayload = (input: CollectionDetailsInput): CollectionDetailsPayload => {
  const items: ReadonlyArray<CollectionCardPayload> = input.items.map((entry) => ({ ...entry }));
  const lead = items[0];
  const synopsis = input.synopsis?.trim() || `Browse all ${items.length} curated titles in ${input.title}.`;
  const breadcrumbs = input.breadcrumbs?.length
    ? [...input.breadcrumbs]
    : [{ label: 'Home', path: '/' }, { label: 'Browse Catalog', path: '/browse' }, { label: input.title }];

  return {
    id: input.id,
    title: input.title,
    contentKind: 'collection',
    synopsis,
    ...(lead?.posterUrl !== undefined ? { posterUrl: lead.posterUrl } : {}),
    ...(lead?.backdropUrl !== undefined ? { backdropUrl: lead.backdropUrl } : {}),
    genres: input.genres?.length ? [...input.genres] : [input.title],
    breadcrumbs,
    collectionItems: items,
  };
};
