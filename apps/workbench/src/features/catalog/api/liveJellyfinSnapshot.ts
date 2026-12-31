import { createJellyfinBackendAdapter } from '@openwebclient/backend-jellyfin';
import type { MediaItem } from '@openwebclient/data-types/media';
import type { WorkbenchBackendSnapshot, WorkbenchSampleItem } from '../../../shared/index.ts';

/** Input parameters for loading a live authenticated Jellyfin catalog snapshot. */
export interface LoadLiveJellyfinSnapshotInput {
  readonly serverUrl: string;
  readonly serverName?: string | null;
  readonly user: { readonly id: string; readonly name?: string | null };
  readonly accessToken: string | null;
  readonly createAdapter?: typeof createJellyfinBackendAdapter;
}

const SPARSE_HOME_FEED_THRESHOLD = 6;
const MAX_LIBRARY_FALLBACK_FETCHES = 3;

const formatDurationLabel = (durationSec: number, isLive: boolean): string => {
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

const resolveStreamFormat = (url: string): WorkbenchSampleItem['streamFormat'] => {
  const lower = url.toLowerCase();
  if (lower.includes('.m3u8')) return 'hls';
  if (lower.includes('.mpd')) return 'dash';
  return 'direct';
};

const buildFallbackStreamUrl = (origin: string, itemId: string, accessToken: string | null): string => {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const tokenParam = accessToken ? `?api_key=${encodeURIComponent(accessToken)}` : '';
  return `${cleanOrigin}/Videos/${encodeURIComponent(itemId)}/master.m3u8${tokenParam}`;
};

const toWorkbenchItem = (
  item: MediaItem,
  origin: string,
  accessToken: string | null,
): WorkbenchSampleItem => {
  const isLive = Boolean(item.isLive || (item.kind ?? '').toLowerCase() === 'live');
  const durationSec = typeof item.durationSec === 'number' && item.durationSec > 0 ? item.durationSec : 0;
  const streamUrl = item.streamUrl || buildFallbackStreamUrl(origin, item.id, accessToken);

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
    synopsis: item.synopsis || 'Streamed live from your connected Jellyfin server.',
  };
};

const mergeUniqueMediaItems = (
  target: Map<string, MediaItem>,
  incoming: ReadonlyArray<MediaItem | null | undefined>,
): void => {
  for (const item of incoming) {
    if (item && item.id && !target.has(item.id)) {
      target.set(item.id, item);
    }
  }
};

/** Fetches live home feed & libraries from an authenticated Jellyfin server into a workbench snapshot. */
export const loadLiveJellyfinSnapshot = async (
  input: LoadLiveJellyfinSnapshotInput,
): Promise<WorkbenchBackendSnapshot> => {
  const cleanOrigin = input.serverUrl.trim().replace(/\/+$/, '');
  const adapter = (input.createAdapter ?? createJellyfinBackendAdapter)({
    serverUrl: cleanOrigin,
    accessToken: input.accessToken,
    userId: input.user.id,
  });

  const [homeFeed, libraries] = await Promise.all([
    adapter.catalog.getHomeFeed(),
    adapter.catalog.getLibraries(),
  ]);

  const byId = new Map<string, MediaItem>();
  mergeUniqueMediaItems(byId, [homeFeed.hero, ...homeFeed.continueWatching, ...homeFeed.nextUp]);
  for (const rail of homeFeed.rails) {
    mergeUniqueMediaItems(byId, rail.items);
  }

  if (byId.size < SPARSE_HOME_FEED_THRESHOLD && libraries.length > 0) {
    const libraryResults = await Promise.all(
      libraries.slice(0, MAX_LIBRARY_FALLBACK_FETCHES).map((lib) =>
        adapter.catalog.browse({ libraryId: lib.id, pageSize: 24 }),
      ),
    );
    for (const res of libraryResults) {
      mergeUniqueMediaItems(byId, res.items);
    }
  }

  const items: ReadonlyArray<WorkbenchSampleItem> = Object.freeze(
    Array.from(byId.values(), (item) => toWorkbenchItem(item, cleanOrigin, input.accessToken)),
  );
  const displayServerName = input.serverName?.trim() || cleanOrigin || 'Jellyfin';
  const profiles = Object.freeze([
    { id: input.user.id, ...(input.user.name ? { name: input.user.name } : {}), maturity: 'Server Policy' },
  ]);

  return Object.freeze({
    flavor: 'jellyfin',
    backendId: 'jellyfin-live',
    label: `Jellyfin · ${displayServerName}`,
    items,
    profiles,
    capabilitiesSummary: `Jellyfin Live · ${displayServerName} · ${libraries.length} libraries · ${items.length} items`,
  });
};
