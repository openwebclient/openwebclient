import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_FALLBACK_SERIES_METADATA,
  DEFAULT_JELLYFIN_EPISODE_FALLBACKS,
} from '../constants/index.ts';
import {
  buildFallbackSeriesItem,
  resolveSeriesSeasonsAndEpisodes,
} from '../liveJellyfinEpisodes.ts';

describe('liveJellyfinEpisodes (#382)', () => {
  it('hydrates and sorts multi-season episodes from single-pass catalog output and falls back per-season when empty', async () => {
    const adapter = {
      catalog: {
        getEpisodes: async (_sid: string, seasonId?: string) => (
          seasonId === 's1' ? [{ id: 'ep-1', title: 'First', durationSec: 1400, streamUrl: 'https://jf.invalid/1.m3u8', streamFormat: 'hls' }] : []
        ),
      },
    } as never;

    const singlePass = await resolveSeriesSeasonsAndEpisodes({
      adapter,
      seriesId: 'ser-1',
      rawSeasons: [{ id: 's1', title: 'Season 1', durationSec: 0, streamUrl: '', streamFormat: 'hls', seasonNumber: 1 } as never],
      rawAllEpisodes: [
        { id: 'ep-2', title: 'Two', durationSec: 1400, streamUrl: 'https://jf.invalid/2.m3u8', streamFormat: 'hls', seasonNumber: 1, episodeNumber: 2 } as never,
        { id: 'ep-1', title: 'One', durationSec: 1400, streamUrl: 'https://jf.invalid/1.m3u8', streamFormat: 'hls', seasonNumber: 1, episodeNumber: 1 } as never,
      ],
      cleanOrigin: 'https://jf.invalid',
      accessToken: 'tok',
    });
    assert.deepEqual(singlePass.episodes.map((e) => e.id), ['ep-1', 'ep-2']);

    const fallback = await resolveSeriesSeasonsAndEpisodes({
      adapter,
      seriesId: 'ser-1',
      rawSeasons: [{ id: 's1', title: 'Season 1', durationSec: 0, streamUrl: '', streamFormat: 'hls', seasonNumber: 1 } as never],
      rawAllEpisodes: [],
      cleanOrigin: 'https://jf.invalid',
      accessToken: 'tok',
    });
    assert.deepEqual(fallback.episodes.map((e) => e.id), ['ep-1']);
  });

  it('builds fallback series metadata from frozen preset constants', () => {
    assert.equal(Object.isFrozen(DEFAULT_FALLBACK_SERIES_METADATA), true);
    assert.equal(Object.isFrozen(DEFAULT_JELLYFIN_EPISODE_FALLBACKS), true);
    const item = buildFallbackSeriesItem('ser-fallback', 'https://jf.invalid', null);
    assert.equal(item.id, 'ser-fallback');
    assert.equal(item.title, DEFAULT_FALLBACK_SERIES_METADATA.title);
    assert.equal(item.kind, DEFAULT_FALLBACK_SERIES_METADATA.kind);
    assert.equal(item.category, DEFAULT_FALLBACK_SERIES_METADATA.category);
    assert.equal(item.rating, DEFAULT_FALLBACK_SERIES_METADATA.rating);
    assert.equal(item.durationLabel, DEFAULT_FALLBACK_SERIES_METADATA.durationLabel);
    assert.equal(item.streamFormat, DEFAULT_FALLBACK_SERIES_METADATA.streamFormat);
  });
});
