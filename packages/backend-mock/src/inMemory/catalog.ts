import type { HomeFeedResult, MediaItem } from '@openwebclient/data-types';
import type { InMemoryStore } from './authAndProfiles.ts';

/** Resolves a catalog, load-test clone, episode, or live-channel item by ID. */
export const resolveInMemoryItem = (store: InMemoryStore, itemId: string): MediaItem | null => {
  const { catalogItems, liveChannels } = store;
  const direct = catalogItems.find((i) => i.id === itemId);
  if (direct) return direct;

  const cloneMatch = /^(.+)-vol(\d+)-\d+$/.exec(itemId);
  if (cloneMatch?.[1]) {
    const parent = catalogItems.find((i) => i.id === cloneMatch[1]);
    if (parent) return { ...parent, id: itemId, title: `${parent.title} [Load-Test Clone #${cloneMatch[2]}]`, resumeSec: 0 };
  }

  for (const parent of catalogItems) {
    const ep = Array.isArray(parent.episodes)
      ? parent.episodes.find((e) => e && typeof e === 'object' && e.id === itemId)
      : undefined;
    if (ep) {
      const epUrl = Reflect.get(ep, 'streamUrl');
      const epFmt = Reflect.get(ep, 'streamFormat');
      const epSeasonId = Reflect.get(ep, 'seasonId');
      const epNumber = Reflect.get(ep, 'episodeNumber');

      return {
        ...parent,
        id: ep.id,
        title: `${parent.title} — ${ep.title}`,
        durationSec: typeof ep.durationSec === 'number' ? ep.durationSec : parent.durationSec,
        durationLabel: ep.durationLabel || parent.durationLabel,
        resumeSec: 0,
        ...(typeof epSeasonId === 'string' ? { seasonId: epSeasonId } : {}),
        ...(typeof epNumber === 'number' ? { episodeNumber: epNumber } : {}),
        ...(typeof epUrl === 'string' ? { streamUrl: epUrl } : {}),
        ...(typeof epFmt === 'string' ? { streamFormat: epFmt } : {}),
      };
    }
  }

  return liveChannels.find((c) => c.id === itemId) ?? null;
};

const buildHomeRails = (hydrated: MediaItem[], isJellyfin: boolean) => {
  const continueWatching = hydrated.filter((i) => i.resumeSec > 0);
  const byGenres = (targets: readonly string[], limit = 16) =>
    hydrated.filter((i) => targets.some((g) => i.genres.includes(g))).slice(0, limit);

  return [
    { id: 'rail-continue', title: 'Continue Watching', items: continueWatching },
    {
      id: 'rail-anime',
      title: isJellyfin ? 'Open Anime & Classic Animation' : 'Anime & Action Simulcasts',
      items: byGenres(['Anime']),
    },
    { id: 'rail-combat', title: 'Classic Boxing & Combat Sports', items: byGenres(['Boxing', 'Combat', 'MMA']) },
    { id: 'rail-cyber', title: 'Sci-Fi & Cyberpunk Cinema', items: byGenres(['Sci-Fi', 'Cyberpunk']) },
    { id: 'rail-noir', title: 'Classic Cinema & Film Noir', items: byGenres(['Noir', 'Thriller']) },
    { id: 'rail-cosmos', title: 'Space, Science & Engineering Docs', items: byGenres(['Space', 'Science', 'Engineering']) },
    { id: 'rail-nature', title: 'Nature & World Expeditions', items: byGenres(['Nature']) },
    { id: 'rail-music', title: 'Music, Concerts & Synthwave', items: byGenres(['Music', 'Concert', 'Ambient']) },
    { id: 'rail-arena', title: 'Sports Arena & Live Broadcasts', items: byGenres(['Arena', 'Sports']) },
    {
      id: 'rail-featured',
      title: isJellyfin ? `Complete Media Library (${hydrated.length})` : `Full Catalog Showcase (${hydrated.length})`,
      items: hydrated.slice(0, 24),
    },
  ].filter((r) => r.items.length > 0);
};

/** Creates the in-memory catalog domain slice for test and reference adapters. */
export const createInMemoryCatalog = (store: InMemoryStore) => {
  const { catalogItems, watchlistIds, playedIds, isJellyfin } = store;

  return {
    async getLibraries() {
      return isJellyfin
        ? [
            { id: 'lib-movies', name: 'Movies', kind: 'movies' },
            { id: 'lib-shows', name: 'TV Shows', kind: 'tvshows' },
            { id: 'lib-music', name: 'Music', kind: 'music' },
            { id: 'lib-livetv', name: 'Live TV', kind: 'livetv' },
          ]
        : [
            { id: 'all', name: 'Featured & Simulcasts', kind: 'mixed' },
            { id: 'lib-shows', name: 'Series', kind: 'tvshows' },
            { id: 'lib-movies', name: 'Films', kind: 'movies' },
          ];
    },
    async getHomeFeed(): Promise<HomeFeedResult> {
      const hydrated = catalogItems.map((i) => ({
        ...i,
        isFavorite: watchlistIds.has(i.id),
        played: playedIds.has(i.id),
      }));
      return {
        hero: hydrated[0] ?? null,
        continueWatching: hydrated.filter((i) => i.resumeSec > 0),
        nextUp: hydrated.filter((i) => i.kind === 'SERIES'),
        rails: buildHomeRails(hydrated, isJellyfin),
      };
    },
    async browse({ libraryId, genre, sort = 'title' }: { libraryId?: string; genre?: string; sort?: string } = {}) {
      let list = catalogItems.slice();
      if (libraryId && libraryId !== 'all') list = list.filter((i) => i.libraryId === libraryId);
      if (genre) list = list.filter((i) => i.genres.some((g) => g.toLowerCase() === genre.toLowerCase()));
      if (sort === 'rating') list.sort((a, b) => (b.communityRating || 0) - (a.communityRating || 0));
      else list.sort((a, b) => a.title.localeCompare(b.title));
      return { items: list, total: list.length };
    },
    async getItemDetails(itemId: string): Promise<MediaItem | null> {
      const found = resolveInMemoryItem(store, itemId);
      if (!found) return null;
      return { ...found, isFavorite: watchlistIds.has(found.id), played: playedIds.has(found.id) };
    },
    async getSeasons(seriesId: string) {
      return catalogItems.find((i) => i.id === seriesId)?.seasons ?? [];
    },
    async getEpisodes(seriesId: string) {
      return catalogItems.find((i) => i.id === seriesId)?.episodes ?? [];
    },
    async getSimilar(itemId: string) {
      return catalogItems.filter((i) => i.id !== itemId).slice(0, 3);
    },
    async search(query: string) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return catalogItems.slice();
      return catalogItems.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.synopsis.toLowerCase().includes(q) ||
          i.genres.some((g) => g.toLowerCase().includes(q)),
      );
    },
  };
};
