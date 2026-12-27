import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import { createStreamingOttCatalogAndUserData } from '#ott/catalogAndUserData';

describe('createStreamingOttCatalogAndUserData', () => {
  it('should normalize OTT catalog libraries, home feed, browse pagination, details, seasons, episodes, similar, and search', async () => {
    const calls: Array<{ path: string; search: string }> = [];
    const rawItem = { id: 'ott-7', title: 'Starlight', kind: 'SERIES' };

    const request = createJsonHttpClient({
      origin: 'https://ott.local',
      fetchImpl: async (url) => {
        const parsed = new URL(url);
        calls.push({ path: parsed.pathname, search: parsed.search });
        let payload: unknown = { items: [rawItem], total: 1 };
        if (parsed.pathname === '/content/v2/discover/home_feed') {
          payload = {
            hero: rawItem,
            continue_watching: [rawItem],
            next_up: [rawItem],
            rails: [{ id: 'r-1', title: 'Popular', items: [rawItem] }],
          };
        } else if (parsed.pathname === '/content/v2/cms/objects/ott-7') {
          payload = rawItem;
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => payload,
        };
      },
    });

    const { catalog } = createStreamingOttCatalogAndUserData({ request });
    assert.equal((await catalog.getLibraries()).length, 3);
    const home = await catalog.getHomeFeed();
    assert.equal(home.hero?.id, 'ott-7');
    assert.equal(home.rails[0]?.items.length, 1);

    const browsed = await catalog.browse({ libraryId: 'simulcast', genre: 'Sci-Fi', page: 2, pageSize: 10 });
    assert.equal(browsed.total, 1);
    const browseCall = calls.find((c) => c.path === '/content/v2/discover/browse');
    assert.ok(browseCall?.search.includes('start=10'));
    assert.ok(browseCall?.search.includes('n=10'));

    assert.equal((await catalog.getItemDetails('ott-7')).id, 'ott-7');
    assert.equal((await catalog.getSeasons('ott-7')).length, 1);
    assert.equal((await catalog.getEpisodes('s-1')).length, 1);
    assert.equal((await catalog.getSimilar('ott-7')).length, 1);
    assert.equal((await catalog.search('Star')).length, 1);
  });
});
