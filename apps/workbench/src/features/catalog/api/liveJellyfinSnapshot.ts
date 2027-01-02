import { createJellyfinBackendAdapter } from '@openwebclient/backend-jellyfin';
import type { MediaItem } from '@openwebclient/data-types/media';
import {
  isMixedContentIpOrigin,
  type ResolvePlaybackStreamOptions,
  type WorkbenchBackendSnapshot,
  type WorkbenchHomeRail,
  type WorkbenchSampleItem,
} from '../../../shared/index.ts';
import { toWorkbenchItem } from './liveJellyfinMapper.ts';
import { createLiveJellyfinSeriesLoader } from './liveJellyfinSeries.ts';

/** Input parameters for loading a live authenticated Jellyfin catalog snapshot. */
export interface LoadLiveJellyfinSnapshotInput {
  readonly serverUrl: string;
  readonly serverName?: string | null;
  readonly user: { readonly id: string; readonly name?: string | null };
  readonly accessToken: string | null;
  readonly createAdapter?: typeof createJellyfinBackendAdapter;
}

const SPARSE_HOME_FEED_THRESHOLD = 6;
const MAX_LIBRARY_FALLBACK_FETCHES = 4;

const mergeUniqueMediaItems = (target: Map<string, MediaItem>, incoming: ReadonlyArray<MediaItem | null | undefined>): void => {
  for (const item of incoming) {
    if (item && item.id && !target.has(item.id)) target.set(item.id, item);
  }
};

const mapUniqueItems = (raw: ReadonlyArray<MediaItem | null | undefined>, origin: string, accessToken: string | null): ReadonlyArray<WorkbenchSampleItem> => {
  const seen = new Set<string>();
  const out: WorkbenchSampleItem[] = [];

  for (const entry of raw) {
    if (entry && entry.id && !seen.has(entry.id)) {
      seen.add(entry.id);
      out.push(toWorkbenchItem(entry, origin, accessToken));
    }
  }
  return Object.freeze(out);
};

/** Fetches live home feed & libraries from an authenticated Jellyfin server into a workbench snapshot. */
export const loadLiveJellyfinSnapshot = async (input: LoadLiveJellyfinSnapshotInput): Promise<WorkbenchBackendSnapshot> => {
  const cleanOrigin = input.serverUrl.trim().replace(/\/+$/, '');
  const userId = input.user.id.trim();
  const accessToken = input.accessToken?.trim() ?? '';
  if (!cleanOrigin || !userId || !accessToken) {
    throw new Error('Jellyfin session requires non-empty serverUrl, userId, and accessToken.');
  }
  const adapter = (input.createAdapter ?? createJellyfinBackendAdapter)({
    serverUrl: cleanOrigin,
    accessToken,
    userId,
  });

  const [homeFeed, libraries] = await Promise.all([adapter.catalog.getHomeFeed(), adapter.catalog.getLibraries()]);
  const byId = new Map<string, MediaItem>();
  mergeUniqueMediaItems(byId, [homeFeed.hero, ...homeFeed.continueWatching, ...homeFeed.nextUp]);
  for (const rail of homeFeed.rails) mergeUniqueMediaItems(byId, rail.items);

  const homeRails: WorkbenchHomeRail[] = [];
  const pushRail = (id: string, title: string, kind: WorkbenchHomeRail['kind'], raw: ReadonlyArray<MediaItem>): void => {
    const mapped = mapUniqueItems(raw, cleanOrigin, input.accessToken);
    if (mapped.length > 0) homeRails.push({ id, title, kind, items: mapped });
  };

  pushRail('carousel-continue', 'Continue Watching', 'continue', homeFeed.continueWatching);
  pushRail('carousel-next-up', 'Next Up', 'next-up', homeFeed.nextUp);
  for (const rail of homeFeed.rails) pushRail(`carousel-rail-${rail.id}`, rail.title, 'rail', rail.items);

  if (byId.size < SPARSE_HOME_FEED_THRESHOLD && libraries.length > 0) {
    const libraryResults = await Promise.all(
      libraries.slice(0, MAX_LIBRARY_FALLBACK_FETCHES).map(async (lib) => ({
        lib,
        res: await adapter.catalog.browse({ libraryId: lib.id, pageSize: 24 }),
      })),
    );
    for (const { lib, res } of libraryResults) {
      mergeUniqueMediaItems(byId, res.items);
      if (!homeRails.some((r) => r.title === lib.name)) pushRail(`carousel-lib-${lib.id}`, lib.name, 'library', res.items);
    }
  }

  const items: ReadonlyArray<WorkbenchSampleItem> = Object.freeze(
    Array.from(byId.values(), (item) => toWorkbenchItem(item, cleanOrigin, input.accessToken)),
  );
  const rawHero = homeFeed.hero ?? homeFeed.continueWatching[0] ?? homeFeed.nextUp[0] ?? homeFeed.rails.find((r) => r.items.length > 0)?.items[0] ?? null;
  const heroItem = rawHero ? toWorkbenchItem(rawHero, cleanOrigin, input.accessToken) : (items[0] ?? null);

  const { loadSeriesDetails, resolveNextEpisode } = createLiveJellyfinSeriesLoader({
    adapter,
    cleanOrigin,
    accessToken: input.accessToken,
    nextUpFeed: homeFeed.nextUp,
  });

  const resolvePlaybackStream = async (
    item: WorkbenchSampleItem,
    options?: ResolvePlaybackStreamOptions,
  ) => {
    const info = await adapter.playback.resolvePlaybackInfo(item.id, {
      ...(options?.audioTrackId !== undefined ? { audioTrackId: options.audioTrackId } : {}),
      ...(options?.subtitleTrackId !== undefined ? { subtitleTrackId: options.subtitleTrackId } : {}),
      ...(options?.startTimeSec !== undefined ? { startTimeSec: options.startTimeSec } : {}),
    });
    return {
      streamUrl: info.streamUrl,
      format: info.format,
      playMethod: info.playMethod,
      audioTracks: info.audioTracks,
      subtitleTracks: info.subtitleTracks,
      ...(info.audioTrackDescriptors !== undefined ? { audioTrackDescriptors: info.audioTrackDescriptors } : {}),
      ...(info.subtitleTrackDescriptors !== undefined ? { subtitleTrackDescriptors: info.subtitleTrackDescriptors } : {}),
      skipSegments: info.skipSegments,
      trickplayCues: info.trickplayCues,
      adBreaks: info.adBreaks,
      ...(info.mediaSourceId !== undefined ? { mediaSourceId: info.mediaSourceId } : {}),
      ...(info.playSessionId !== undefined ? { playSessionId: info.playSessionId } : {}),
      ...(info.subtitlesUrl !== undefined ? { subtitlesUrl: info.subtitlesUrl } : {}),
      ...(info.assSubtitleUrl !== undefined ? { assSubtitleUrl: info.assSubtitleUrl } : {}),
      ...(info.fontAttachmentUrls !== undefined ? { fontAttachmentUrls: info.fontAttachmentUrls } : {}),
    };
  };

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
    heroItem,
    homeRails: Object.freeze(homeRails),
    libraries: Object.freeze(libraries.map((l) => ({ id: l.id, name: l.name, kind: l.kind ?? 'Collection' }))),
    mixedContentOrigin: isMixedContentIpOrigin(cleanOrigin) ? cleanOrigin : null,
    resolvePlaybackStream,
    loadSeriesDetails,
    resolveNextEpisode,
  });
};
