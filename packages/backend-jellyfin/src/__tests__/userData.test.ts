import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';
import { createJellyfinUserData } from '#jellyfin/userData';

describe('createJellyfinUserData', () => {
  it('should manage Jellyfin favorites, watch history, played markers, and playlists', async () => {
    const sampleRaw = { Id: 'it-1', Name: 'Cosmos', Type: 'Series' };
    const state: JellyfinAdapterState = { accessToken: 'tok', userId: 'u-1', currentUser: null };

    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ Items: [sampleRaw] }),
      }),
    });

    const userData = createJellyfinUserData({ request, state, origin: 'https://jf.local' });
    assert.equal((await userData.getWatchlist()).length, 1);
    assert.deepEqual(await userData.toggleWatchlist('it-1', true), { itemId: 'it-1', inWatchlist: true });
    assert.deepEqual(await userData.toggleWatchlist('it-1', false), { itemId: 'it-1', inWatchlist: false });
    assert.equal((await userData.getWatchHistory()).length, 1);
    assert.equal((await userData.clearWatchHistory()).cleared, false);
    assert.deepEqual(await userData.setPlayed('it-1', true), { itemId: 'it-1', played: true });
    assert.deepEqual(await userData.setPlayed('it-1', false), { itemId: 'it-1', played: false });
    assert.equal((await userData.getPlaylists()).length, 1);
    await userData.createPlaylist({ name: 'Sci-Fi', itemIds: ['it-1'] });
  });
});
