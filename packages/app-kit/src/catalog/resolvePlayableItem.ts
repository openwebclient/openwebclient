import { buildSeriesEpisodes, readRawEpisodes } from './seriesMetadata.ts';

const normalizeFormat = (raw: unknown): 'dash' | 'hls' | 'direct' => {
  const s = String(raw ?? 'dash').toLowerCase();
  return s === 'hls' || s === 'direct' ? s : 'dash';
};

/** Structural catalog item shape accepted by `resolvePlayableCatalogItem`. */
export interface PlayableCatalogItemLike {
  readonly id: string;
  readonly title: string;
  readonly kind?: string | undefined;
  readonly streamUrl: string;
  readonly streamFormat: string;
  readonly durationSec?: number | undefined;
  readonly durationLabel?: string | undefined;
  readonly isLive?: boolean | undefined;
  readonly episodes?: ReadonlyArray<unknown> | undefined;
}

/** Resolves a top-level item or nested series episode by `id`, inheriting parent series metadata. */
export const resolvePlayableCatalogItem = <TItem extends PlayableCatalogItemLike>(
  items: ReadonlyArray<TItem>,
  id: string,
): TItem | null => {
  if (!id) return null;
  const direct = items.find((entry) => entry.id === id);
  if (direct) return direct;

  for (const series of items) {
    const rawEpisodes = readRawEpisodes({ episodes: series.episodes });

    const episodes =
      rawEpisodes.length > 0
        ? rawEpisodes
        : series.kind === 'series'
          ? buildSeriesEpisodes({
              id: series.id,
              title: series.title,
              ...(series.durationLabel !== undefined ? { durationLabel: series.durationLabel } : {}),
            })
          : [];
    const ep = episodes.find((entry) => entry.id === id);
    if (!ep) continue;

    const title = ep.title.startsWith(series.title) ? ep.title : `${series.title} — ${ep.title}`;
    const durationSec = ep.durationSec ?? series.durationSec;
    const durationLabel = ep.durationLabel ?? series.durationLabel;

    return {
      ...series,
      id: ep.id,
      title,
      kind: 'EPISODE',
      streamUrl: ep.streamUrl || series.streamUrl,
      streamFormat: normalizeFormat(ep.streamFormat ?? series.streamFormat),
      isLive: false,
      ...(durationSec !== undefined ? { durationSec } : {}),
      ...(durationLabel !== undefined ? { durationLabel } : {}),
    };
  }
  return null;
};

/** Resolves the next playable item (next episode within a series, or next top-level catalog item). */
export const resolveNextPlayableItem = <TItem extends PlayableCatalogItemLike>(
  items: ReadonlyArray<TItem>,
  currentItem: TItem,
): TItem | null => {
  const idx = items.findIndex((entry) => entry.id === currentItem.id);
  if (idx >= 0) return items[(idx + 1) % items.length] ?? null;

  const episodes = readRawEpisodes({ episodes: currentItem.episodes });
  const epIdx = episodes.findIndex((ep) => ep.id === currentItem.id);
  if (epIdx >= 0 && epIdx + 1 < episodes.length) {
    const nextEpId = episodes[epIdx + 1]?.id;
    if (nextEpId) {
      const nextEp = resolvePlayableCatalogItem(items, nextEpId);
      if (nextEp) return nextEp;
    }
  }

  const seriesIdx = items.findIndex((series) =>
    readRawEpisodes({ episodes: series.episodes }).some((ep) => ep.id === currentItem.id),
  );
  if (seriesIdx >= 0) return items[(seriesIdx + 1) % items.length] ?? null;
  return items[0] ?? null;
};
