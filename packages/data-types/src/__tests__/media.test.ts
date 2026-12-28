import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type {
  MediaEpisode,
  MediaItem,
  MediaSeason,
  RawMediaItemInput,
  SkipSegment,
} from '../media.ts';

describe('data-types/media', () => {
  it('supports canonical MediaItem, MediaSeason, MediaEpisode, and SkipSegment shapes', () => {
    const intro: SkipSegment = { label: 'Intro', startSec: 12, endSec: 75 };
    const season: MediaSeason = { id: 'season-1', title: 'Season 1', seasonNumber: 1 };
    const episode: MediaEpisode = {
      id: 'ep-1',
      seasonId: season.id,
      title: 'Pilot',
      durationSec: 2700,
      durationLabel: '45m',
    };

    const item: MediaItem = {
      id: 'series-1',
      title: 'Orbital Drift',
      kind: 'series',
      libraryId: 'lib-vod',
      synopsis: 'Deep space drama.',
      rating: 'TV-14',
      year: 2025,
      genres: ['Sci-Fi'],
      durationSec: 2700,
      durationLabel: '45m',
      resumeSec: 120,
      isLive: false,
      played: false,
      isFavorite: true,
      communityRating: 8.4,
      skipSegments: [intro],
      seasons: [season],
      episodes: [episode],
      tracks: [],
      artist: null,
      album: null,
      streamUrl: 'https://example.invalid/stream.m3u8',
      streamFormat: 'hls',
    };

    assert.equal(item.skipSegments[0]?.label, 'Intro');
    assert.equal(item.seasons[0]?.seasonNumber, 1);
    assert.equal(item.episodes[0]?.title, 'Pilot');
  });

  it('accepts camelCase and PascalCase fields on RawMediaItemInput', () => {
    const raw: RawMediaItemInput = {
      Id: 'jf-42',
      Name: 'Telemetry',
      Type: 'Movie',
      RunTimeTicks: 36_000_000_000,
      UserData: { PlaybackPositionTicks: 0, Played: false, IsFavorite: true },
    };

    assert.equal(raw.Id, 'jf-42');
    assert.equal(raw.UserData?.IsFavorite, true);
  });
});
