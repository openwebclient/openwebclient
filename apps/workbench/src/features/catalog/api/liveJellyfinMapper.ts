import type { MediaItem } from '@openwebclient/data-types/media';
import type { WorkbenchSampleItem } from '../../../shared/index.ts';

export const readOptStr = (obj: object, key: string): string | undefined => {
  const val: unknown = Reflect.get(obj, key);
  return typeof val === 'string' && val.length > 0 ? val : undefined;
};

export const readOptNum = (obj: object, key: string): number | undefined => {
  const val: unknown = Reflect.get(obj, key);
  return typeof val === 'number' && Number.isFinite(val) ? val : undefined;
};

export const readOptBool = (obj: object, key: string): boolean | undefined => {
  const val: unknown = Reflect.get(obj, key);
  return typeof val === 'boolean' ? val : undefined;
};

export const formatDurationLabel = (durationSec: number, isLive: boolean): string => {
  if (isLive) return 'LIVE';
  if (durationSec <= 0) return '—';

  const totalMin = Math.round(durationSec / 60);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
};

const resolveCategory = (item: MediaItem, isLive: boolean): WorkbenchSampleItem['category'] => {
  if (isLive) return 'live';

  const lowerKind = (item.kind ?? '').toLowerCase();
  const genres = (item.genres ?? []).map((g) => g.toLowerCase());
  if (lowerKind === 'audio' || lowerKind === 'musicvideo' || genres.includes('music')) return 'music';
  if (genres.some((g) => g.includes('anime'))) return 'anime';

  if (genres.some((g) => g.includes('documentary'))) return 'documentary';
  if (genres.some((g) => g.includes('action') || g.includes('martial'))) return 'combat';
  if (genres.some((g) => g.includes('noir') || g.includes('crime') || g.includes('thriller'))) return 'noir';
  if (genres.some((g) => g.includes('sport'))) return 'sports';
  return 'scifi';
};

export const resolveStreamFormat = (url: string): WorkbenchSampleItem['streamFormat'] => {
  const lower = url.toLowerCase();
  if (lower.includes('.m3u8')) return 'hls';
  if (lower.includes('.mpd')) return 'dash';
  return 'direct';
};

export const buildFallbackStreamUrl = (origin: string, itemId: string, accessToken: string | null): string => {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const tokenParam = accessToken ? `?api_key=${encodeURIComponent(accessToken)}` : '';
  return `${cleanOrigin}/Videos/${encodeURIComponent(itemId)}/master.m3u8${tokenParam}`;
};

/** Maps a contract `MediaItem` into a Workbench catalog item. */
export const toWorkbenchItem = (
  item: MediaItem,
  origin: string,
  accessToken: string | null,
): WorkbenchSampleItem => {
  const isLive = Boolean(item.isLive || (item.kind ?? '').toLowerCase() === 'live');
  const durationSec = typeof item.durationSec === 'number' && item.durationSec > 0 ? item.durationSec : 0;
  const streamUrl = item.streamUrl || buildFallbackStreamUrl(origin, item.id, accessToken);

  const raw: Record<string, unknown> = item;
  const seasonId = readOptStr(raw, 'seasonId');
  const seasonNumber = readOptNum(raw, 'seasonNumber');
  const episodeNumber = readOptNum(raw, 'episodeNumber');

  return {
    id: item.id,
    title: item.title || 'Untitled',
    kind: item.kind || 'Movie',
    category: resolveCategory(item, isLive),
    rating: item.rating || 'NR',
    year: typeof item.year === 'number' && item.year > 0 ? item.year : new Date().getFullYear(),
    durationSec,
    durationLabel: formatDurationLabel(durationSec, isLive),
    isLive,
    streamUrl,
    streamFormat: resolveStreamFormat(streamUrl),
    ...(item.posterUrl ? { posterUrl: item.posterUrl } : {}),
    ...(item.backdropUrl ? { backdropUrl: item.backdropUrl } : {}),
    ...(item.previewUrl ? { previewUrl: item.previewUrl } : {}),
    ...(typeof item.progressPct === 'number' ? { progressPct: item.progressPct } : {}),
    ...(item.seriesId ? { seriesId: item.seriesId } : {}),
    ...(item.parentId ? { parentId: item.parentId } : {}),
    ...(item.seriesName ? { seriesName: item.seriesName } : {}),
    ...(seasonId ? { seasonId } : {}),
    ...(seasonNumber !== undefined ? { seasonNumber } : {}),
    ...(episodeNumber !== undefined ? { episodeNumber } : {}),
    synopsis: item.synopsis || 'Streamed live from your connected Jellyfin server.',
  };
};
