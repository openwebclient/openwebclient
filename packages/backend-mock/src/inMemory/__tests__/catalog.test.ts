import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeMediaItem } from '@openwebclient/backend-contract/contract';
import type { InMemoryStore } from '#mock/inMemory/authAndProfiles';
import { createInMemoryCatalog, resolveInMemoryItem } from '#mock/inMemory/catalog';

function makeCatalogStore(): InMemoryStore {
  return {
    isJellyfin: true,
    catalogItems: [
      normalizeMediaItem({
        id: 'series-1',
        title: 'Cosmos',
        kind: 'SERIES',
        libraryId: 'lib-shows',
        genres: ['Science'],
        communityRating: 9.2,
        seasons: [{ id: 's-1', title: 'Season 1' }],
        episodes: [{ id: 'ep-1', title: 'Ep 1', streamUrl: 'https://cdn/ep1.mp4', streamFormat: 'mp4' }],
      }),
      normalizeMediaItem({
        id: 'movie-1',
        title: 'Alpha',
        kind: 'MOVIE',
        libraryId: 'lib-movies',
        genres: ['Drama'],
        communityRating: 7.5,
        resumeSec: 30,
      }),
    ],
    liveChannels: [normalizeMediaItem({ id: 'ch-1', title: 'Live 1', kind: 'LIVE', isLive: true })],
    guidePrograms: [],
    session: { authenticated: true, user: { id: 'u', name: 'U', isAdmin: true }, activeProfileId: 'p' },
    profiles: [],
    watchlistIds: new Set(['series-1']),
    playedIds: new Set(),
    watchHistory: [],
    ratings: new Map(),
    playlists: [],
    timers: [],
    syncGroups: [],
    remoteSessions: [],
    libraryRefreshCount: 0,
  };
}

describe('createInMemoryCatalog & resolveInMemoryItem', () => {
  it('should browse with library, genre, and rating sort, resolve clones/episodes/channels, and search', async () => {
    const store = makeCatalogStore();
    const catalog = createInMemoryCatalog(store);

    assert.equal(resolveInMemoryItem(store, 'ep-1')?.['streamUrl'], 'https://cdn/ep1.mp4');
    assert.match(String(resolveInMemoryItem(store, 'movie-1-vol2-3')?.title), /\[Load-Test Clone #2\]/);
    assert.equal(resolveInMemoryItem(store, 'ch-1')?.id, 'ch-1');

    const home = await catalog.getHomeFeed();
    assert.equal(home.hero?.id, 'series-1');
    assert.equal(home.hero?.isFavorite, true);

    const byRating = await catalog.browse({ sort: 'rating' });
    assert.equal(byRating.items[0]?.id, 'series-1');
    const byGenre = await catalog.browse({ libraryId: 'all', genre: 'Science' });
    assert.ok(byGenre.items.every((i) => i.genres.includes('Science')));

    assert.equal((await catalog.getItemDetails('series-1'))?.id, 'series-1');
    assert.equal((await catalog.getSeasons('series-1')).length, 1);
    assert.equal((await catalog.getEpisodes('series-1')).length, 1);
    assert.equal((await catalog.getSimilar('series-1')).some((i) => i.id === 'series-1'), false);
    assert.equal((await catalog.search('')).length, 2);
    assert.equal((await catalog.search('Cos')).length, 1);
  });
});
