import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeMediaItem } from '@openwebclient/backend-contract/contract';
import type { InMemoryStore } from '#mock/inMemory/authAndProfiles';
import { createInMemoryUserData } from '#mock/inMemory/userData';

describe('createInMemoryUserData', () => {
  it('should toggle watchlist, clear watchHistory, mark played, rate items, and create playlists', async () => {
    const store: InMemoryStore = {
      isJellyfin: false,
      catalogItems: [normalizeMediaItem({ id: 'item-1', title: 'Doc 1', kind: 'MOVIE' })],
      liveChannels: [],
      guidePrograms: [],
      session: { authenticated: true, user: { id: 'u', name: 'U', isAdmin: false }, activeProfileId: 'p' },
      profiles: [],
      watchlistIds: new Set(),
      playedIds: new Set(),
      watchHistory: [normalizeMediaItem({ id: 'item-1', title: 'Doc 1', kind: 'MOVIE' })],
      ratings: new Map(),
      playlists: [],
      timers: [],
      syncGroups: [],
      remoteSessions: [],
      libraryRefreshCount: 0,
    };

    const userData = createInMemoryUserData(store);
    await userData.toggleWatchlist('item-1', true);
    assert.equal((await userData.getWatchlist()).length, 1);
    await userData.toggleWatchlist('item-1');
    assert.equal((await userData.getWatchlist()).length, 0);

    assert.deepEqual(await userData.setPlayed('item-1', true), { itemId: 'item-1', played: true });
    assert.deepEqual(await userData.setPlayed('item-1', false), { itemId: 'item-1', played: false });
    assert.deepEqual(await userData.rateItem('item-1', 5), { itemId: 'item-1', rating: 5 });

    const pl = await userData.createPlaylist({ name: 'Weekend', itemIds: ['item-1'] });
    assert.ok((await userData.getPlaylists()).some((p) => p.id === pl.id));

    assert.equal((await userData.getWatchHistory()).length, 1);
    assert.deepEqual(await userData.clearWatchHistory(), { cleared: true });
    assert.equal((await userData.getWatchHistory()).length, 0);
  });
});
