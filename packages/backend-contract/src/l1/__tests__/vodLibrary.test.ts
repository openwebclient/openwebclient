import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isVodLibraryExtension, VOD_LIBRARY_CAPABILITY, type VodLibraryExtension } from '../vodLibrary.ts';

describe('L1 VodLibraryExtension (#169)', () => {
  it('validates complete VodLibraryExtension implementations and rejects partial objects', async () => {
    const ext: VodLibraryExtension = {
      async getSeries(id) { return { id, title: 'Series One', seasonCount: 1, episodeCount: 10 }; },
      async getSeasons(seriesId) { return [{ id: 's1', seriesId, seasonNumber: 1, title: 'Season 1', episodeCount: 10 }]; },
      async getEpisodes(seriesId, seasonId = 's1') {
        return [{ id: 'ep1', seriesId, seasonId, episodeNumber: 1, title: 'Pilot', durationSec: 1800 }];
      },
      async getTrickplay(itemId) {
        return { itemId, intervalMs: 5000, width: 320, height: 180, columns: 4, rows: 4, spriteUrls: ['https://example.invalid/tp.jpg'] };
      },
      async getMediaSegments() { return [{ id: 'seg1', kind: 'intro', startSec: 0, endSec: 30 }]; },
      async getPlayState(itemId) { return { itemId, positionSec: 0, played: false, isFavorite: false, playCount: 0 }; },
      async updatePlayState(itemId, patch) {
        return { itemId, positionSec: patch.positionSec ?? 0, played: patch.played ?? true, isFavorite: false, playCount: 1 };
      },
    };

    assert.equal(VOD_LIBRARY_CAPABILITY, 'vodLibrary');
    assert.equal(isVodLibraryExtension(ext), true);
    assert.equal((await ext.getSeries('ser-1'))?.title, 'Series One');
    assert.equal((await ext.updatePlayState('ep1', { played: true })).played, true);
    assert.equal(isVodLibraryExtension({ getSeries: () => null }), false);
    assert.equal(isVodLibraryExtension(null), false);
  });
});
