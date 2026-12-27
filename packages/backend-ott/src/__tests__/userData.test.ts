import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import { createStreamingOttUserData } from '#ott/userData';

describe('createStreamingOttUserData', () => {
  it('should manage OTT watchlist, watch history, played state, ratings, and custom playlists', async () => {
    const calls: Array<{ method: string; path: string }> = [];
    const rawItem = { id: 'ott-1', title: 'Frontier', kind: 'SERIES' };

    const request = createJsonHttpClient({
      origin: 'https://ott.local',
      fetchImpl: async (url, init) => {
        const parsed = new URL(url);
        calls.push({ method: init?.method || 'GET', path: parsed.pathname });
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({ items: [rawItem], ok: true }),
        };
      },
    });

    const sut = createStreamingOttUserData(request);
    assert.equal((await sut.getWatchlist()).length, 1);
    assert.deepEqual(await sut.toggleWatchlist('ott-1', true), { itemId: 'ott-1', inWatchlist: true });
    assert.deepEqual(await sut.toggleWatchlist('ott-1', false), { itemId: 'ott-1', inWatchlist: false });
    assert.equal((await sut.getWatchHistory()).length, 1);
    assert.deepEqual(await sut.clearWatchHistory(), { cleared: true });
    assert.deepEqual(await sut.setPlayed('ott-1', true), { itemId: 'ott-1', played: true });
    assert.deepEqual(await sut.rateItem('ott-1', 4), { itemId: 'ott-1', rating: 4 });
    assert.equal((await sut.getPlaylists()).length, 1);
    await sut.createPlaylist({ name: 'Watch Later', itemIds: ['ott-1'] });

    assert.ok(calls.some((c) => c.method === 'POST' && c.path === '/content/v2/discover/watchlist'));
    assert.ok(calls.some((c) => c.method === 'DELETE' && c.path === '/content/v2/discover/watchlist/ott-1'));
    assert.ok(calls.some((c) => c.method === 'PUT' && c.path === '/content-reviews/v2/user/rating/ott-1'));
  });
});
