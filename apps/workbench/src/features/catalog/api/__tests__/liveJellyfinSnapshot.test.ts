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
  it('hydrates contract-driven homeRails, heroItem, resolvePlaybackStream, loadSeriesDetails, and resolveNextEpisode', async () => {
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
              nextUp: [{ ...makeMediaItem('ep-2', 'Episode 2', { kind: 'Episode', genres: ['Anime'] }), seriesId: 'ser-1' }],
              rails: [{ id: 'empty', title: 'Empty Rail', items: [] }],
            }),
            getLibraries: async () => [
              { id: 'lib-1', name: 'Movies', kind: 'movies' },
              { id: 'lib-2', name: 'Anime', kind: 'tvshows' },
            ],
            browse: async ({ libraryId }: { libraryId?: string }) => {
              browseCalls.push(libraryId ?? '');
              return { items: [makeMediaItem(`lib-${libraryId}-1`, `Library Item ${libraryId}`)], total: 1 };
            },
            getItemDetails: async () => makeMediaItem('ser-1', 'Cyber Series', { kind: 'Series' }),
            getSeasons: async () => [{ id: 's1', title: 'Season 1', seasonNumber: 1 }],
            getEpisodes: async () => [
              { id: 'ep-1', title: 'Pilot', episodeNumber: 1, durationSec: 1440, streamUrl: 'https://jf.local:8096/Videos/ep-1/master.m3u8' },
              { id: 'ep-2', title: 'Second', episodeNumber: 2, durationSec: 1440, streamUrl: 'https://jf.local:8096/Videos/ep-2/master.m3u8' },
            ],
          },
          playback: {
            resolvePlaybackInfo: async (itemId: string) => ({
              itemId,
              mediaSourceId: `ms-${itemId}`,
              playSessionId: 'ps-1',
              streamUrl: `https://jf.local:8096/Videos/${itemId}/stream.m3u8?PlaySessionId=ps-1`,
              format: 'hls',
              playMethod: 'Transcode',
              audioTracks: ['Japanese'],
              subtitleTracks: ['off', 'English'],
              subtitlesUrl: null,
              assSubtitleUrl: null,
              fontAttachmentUrls: [],
              skipSegments: [],
              trickplayCues: [],
              adBreaks: [],
            }),
          },
        });
      },
    });

    assert.equal(snapshot.flavor, 'jellyfin');
    assert.equal(snapshot.backendId, 'jellyfin-live');
    assert.equal(snapshot.heroItem?.id, 'm-1');
    assert.deepEqual(browseCalls, ['lib-1', 'lib-2']);
    assert.equal(snapshot.homeRails?.some((r) => r.title === 'Empty Rail'), false);
    assert.equal(snapshot.homeRails?.[0]?.title, 'Continue Watching');

    const stream = await snapshot.resolvePlaybackStream?.(snapshot.items[0]!);
    assert.equal(stream?.mediaSourceId, 'ms-m-1');
    assert.equal(stream?.playMethod, 'Transcode');

    const series = await snapshot.loadSeriesDetails?.('ser-1');
    assert.equal(series?.featuredEpisode?.id, 'ep-2');
    assert.equal(series?.episodes.length, 2);

    const ep1 = { ...snapshot.items[1]!, id: 'ep-1', seriesId: 'ser-1' };
    const nextEp = await snapshot.resolveNextEpisode?.(ep1);
    assert.equal(nextEp?.id, 'ep-2');

    await assert.rejects(
      () => loadLiveJellyfinSnapshot({ serverUrl: 'https://jf.example', user: { id: '' }, accessToken: 'tok-1' }),
      /non-empty serverUrl, userId, and accessToken/,
    );
  });
});
