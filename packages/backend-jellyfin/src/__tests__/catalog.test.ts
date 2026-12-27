import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';
import { createJellyfinCatalog } from '#jellyfin/catalog';

describe('createJellyfinCatalog', () => {
  it('should query Views, HomeFeed, browse, details, seasons, episodes, similar, and Search/Hints', async () => {
    const sampleRaw = { Id: 'it-1', Name: 'Cosmos', Type: 'Series', ProductionYear: 2025 };
    const state: JellyfinAdapterState = { accessToken: 'tok-1', userId: 'u-9', currentUser: null };

    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      fetchImpl: async (url) => {
        const parsed = new URL(url);
        let payload: unknown = { Items: [sampleRaw], TotalRecordCount: 1 };
        if (parsed.pathname.endsWith('/Views')) {
          payload = { Items: [{ Id: 'v-1', Name: 'Movies', CollectionType: 'movies' }] };
        } else if (parsed.pathname.endsWith('/Items/Latest')) {
          payload = [sampleRaw];
        } else if (parsed.pathname.endsWith('/Search/Hints')) {
          payload = { SearchHints: [{ Id: 'it-1', Name: 'Cosmos', Type: 'Series', ProductionYear: 2025 }] };
        } else if (parsed.pathname.endsWith('/Items/it-1')) {
          payload = sampleRaw;
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => payload,
        };
      },
    });

    const catalog = createJellyfinCatalog({ request, state, origin: 'https://jf.local' });
    assert.equal((await catalog.getLibraries())[0]?.id, 'v-1');

    const feed = await catalog.getHomeFeed();
    assert.equal(feed.hero?.id, 'it-1');
    assert.ok(feed.rails.length >= 1);

    assert.equal((await catalog.browse({ libraryId: 'v-1', page: 2, pageSize: 10 })).total, 1);
    assert.equal((await catalog.getItemDetails('it-1')).id, 'it-1');
    assert.equal((await catalog.getSeasons('it-1')).length, 1);
    assert.equal((await catalog.getEpisodes('it-1', 's-1')).length, 1);
    assert.equal((await catalog.getSimilar('it-1')).length, 1);
    assert.equal((await catalog.search('Cos')).length, 1);
  });
});
