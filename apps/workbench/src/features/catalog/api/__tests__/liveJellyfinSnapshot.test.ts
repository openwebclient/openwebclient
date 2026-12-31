import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeMediaItem, type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { MediaItem } from '@openwebclient/data-types/media';
import { asDomDouble } from '#test-harness';
import { loadLiveJellyfinSnapshot } from '../liveJellyfinSnapshot.ts';

const makeMediaItem = (id: string, title: string, overrides: RawMediaItemInput = {}): MediaItem =>
  normalizeMediaItem({
    id,
    title,
    kind: 'Movie',
    genres: ['Sci-Fi'],
    rating: 'PG-13',
    year: 2025,
    durationSec: 5400,
    streamUrl: `https://jf.local:8096/Videos/${id}/master.m3u8?api_key=tok-1`,
    posterUrl: `https://jf.local:8096/Items/${id}/Images/Primary`,
    synopsis: `Synopsis for ${title}`,
    ...overrides,
  });

describe('liveJellyfinSnapshot', () => {
  it('hydrates WorkbenchBackendSnapshot from getHomeFeed + getLibraries and falls back to browse when sparse', async () => {
    const browseCalls: string[] = [];

    const snapshot = await loadLiveJellyfinSnapshot({
      serverUrl: 'https://jf.local:8096/',
      serverName: 'Home Anime',
      user: { id: 'u-1', name: 'alice' },
      accessToken: 'tok-1',
      createAdapter: (opts) => {
        assert.equal(opts?.serverUrl, 'https://jf.local:8096');
        assert.equal(opts?.accessToken, 'tok-1');
        assert.equal(opts?.userId, 'u-1');
        return asDomDouble({
          catalog: {
            getHomeFeed: async () => ({
              hero: makeMediaItem('m-1', 'Hero Film'),
              continueWatching: [makeMediaItem('m-1', 'Hero Film')],
              nextUp: [makeMediaItem('m-2', 'Episode 2', { kind: 'Episode', genres: ['Anime'] })],
              rails: [],
            }),
            getLibraries: async () => [
              { id: 'lib-1', name: 'Movies', kind: 'movies' },
              { id: 'lib-2', name: 'Anime', kind: 'tvshows' },
            ],
            browse: async ({ libraryId }: { libraryId?: string }) => {
              browseCalls.push(libraryId ?? '');
              return {
                items: [makeMediaItem(`lib-${libraryId}-1`, `Library Item ${libraryId}`)],
                total: 1,
              };
            },
          },
        });
      },
    });

    assert.equal(snapshot.flavor, 'jellyfin');
    assert.equal(snapshot.backendId, 'jellyfin-live');
    assert.equal(snapshot.label, 'Jellyfin · Home Anime');
    assert.deepEqual(browseCalls, ['lib-1', 'lib-2']);
    assert.equal(snapshot.items.length, 4);
    assert.equal(snapshot.items[0]?.title, 'Hero Film');
    assert.equal(snapshot.items[0]?.streamFormat, 'hls');
    assert.equal(snapshot.items[1]?.category, 'anime');
    assert.equal(snapshot.profiles[0]?.name, 'alice');
  });
});
