import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { markCorruptVideos } from '#src/utils/markCorruptVideos';

describe('markCorruptVideos', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('quarantines malformed sources and logs error when all sources are corrupt', () => {
    const errorSpy = mock.method(console, 'error', () => {});
    const mixed = markCorruptVideos(
      [
        { id: 'v-good', url: 'https://cdn.example.com/v1.mpd' },
        { id: 'v-bad', url: '' },
      ],
      'ep-7',
    );
    assert.equal(mixed.sources[0]?.corruptVideo, false);
    assert.equal(mixed.sources[1]?.corruptVideo, true);
    assert.equal(mixed.validSources.length, 1);
    assert.equal(errorSpy.mock.callCount(), 0);

    const allBad = markCorruptVideos([{ id: 'v-bad-1', url: '' }], 'ep-8');
    assert.equal(allBad.allCorrupted, true);
    assert.equal(errorSpy.mock.callCount(), 1);
  });
});
