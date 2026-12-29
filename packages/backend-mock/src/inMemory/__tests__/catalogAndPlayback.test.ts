import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeMediaItem } from '@openwebclient/backend-contract/contract';
import type { InMemoryStore } from '#mock/inMemory/authAndProfiles';
import { createInMemoryCatalogAndPlayback } from '#mock/inMemory/catalogAndPlayback';

describe('createInMemoryCatalogAndPlayback', () => {
  it('should compose catalog and playback slices over InMemoryStore', async () => {
    const store: InMemoryStore = {
      isJellyfin: false,
      catalogItems: [normalizeMediaItem({ id: 'm-1', title: 'Sintel', kind: 'MOVIE' })],
      liveChannels: [],
      guidePrograms: [],
      session: { authenticated: true, user: { id: 'u', name: 'U', isAdmin: false }, activeProfileId: 'p' },
      profiles: [],
      watchlistIds: new Set(),
      playedIds: new Set(),
      watchHistory: [],
      ratings: new Map(),
      playlists: [],
      timers: [],
      syncGroups: [],
      remoteSessions: [],
      libraryRefreshCount: 0,
    };

    const { catalog, playback } = createInMemoryCatalogAndPlayback(store);
    assert.equal((await catalog.getItemDetails('m-1'))?.title, 'Sintel');
    const pb = await playback.resolvePlaybackInfo('m-1');
    assert.equal(pb.itemId, 'm-1');
    assert.equal(pb.playMethod, 'DirectStream');
  });
});
