import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSeriesEpisodes, readRawEpisodes, readRawSeasons } from '../seriesMetadata.ts';

describe('app-kit/catalog/seriesMetadata', () => {
  it('builds deterministic fallback episodes and parses raw seasons/episodes', () => {
    const fallback = buildSeriesEpisodes({ id: 'show-1', title: 'Test Show', progressPct: 95 });
    assert.equal(fallback.length, 3);
    assert.equal(fallback[0]?.watched, true);

    const seasons = readRawSeasons({ seasons: [{ id: 's1', title: 'Season 1' }, { bad: true }] });
    assert.deepEqual(seasons, [{ id: 's1', title: 'Season 1' }]);

    const episodes = readRawEpisodes({
      episodes: [{ id: 'e1', title: 'Pilot', seasonId: 's1', episodeNumber: 1, durationSec: 1400 }],
    });
    assert.equal(episodes.length, 1);
    assert.equal(episodes[0]?.durationSec, 1400);
  });
});
