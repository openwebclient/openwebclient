import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildEpisodeDrawerSeasons } from '../episodeDrawerMapper.ts';

describe('app-kit/player/episodeDrawerMapper', () => {
  it('groups flat episodes into sorted season buckets with fallback labels', () => {
    const seasons = buildEpisodeDrawerSeasons(
      [{ id: 's-1', title: 'First Arc' }, { id: 's-2' }],
      [
        { id: 'e2', seasonId: 's-2', title: 'Two', durationLabel: '24m', progressPct: 50 },
        { id: 'e1', seasonId: 's-1', title: 'One', episodeNumber: 1 },
        { id: 'e3', title: 'Default Season' },
      ],
    );
    assert.equal(seasons.length, 2);
    assert.equal(seasons[0]?.label, 'First Arc');
    assert.equal(seasons[0]?.episodes.length, 2);
    assert.equal(seasons[1]?.label, 'Season 2');
    assert.equal(seasons[1]?.episodes[0]?.progressPercent, 50);
  });
});
