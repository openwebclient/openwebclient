import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applySubtitleDelayOffset,
  buildExternalPlayerUrl,
  mergeDualSubtitleCues,
  normalizeMediaSegments,
} from '#src/mediaSegmentHelpers';

describe('mediaSegmentHelpers', () => {
  it('shifts subtitle cues, merges dual cues, normalizes Jellyfin segments, and builds external URLs', () => {
    const shifted = applySubtitleDelayOffset(
      [
        { id: 'cue-1', startSec: 0.5, endSec: 2, text: 'A' },
        { id: 'cue-2', startSec: Number.NaN, endSec: Number.NaN, text: 'B' },
      ],
      -1000,
    );
    assert.equal(shifted[0]?.startSec, 0);
    assert.equal(shifted[0]?.endSec, 1);
    assert.equal(shifted[1]?.startSec, 0);
    assert.equal(shifted[1]?.endSec, 0);

    assert.equal(mergeDualSubtitleCues('English', null), 'English');
    assert.equal(mergeDualSubtitleCues('English', '日本語'), 'English\n日本語');

    const segs = normalizeMediaSegments([
      { Type: 'Recap', StartTicks: 100_000_000, EndTicks: 300_000_000 },
      { Type: 'Invalid', StartTicks: 500_000_000, EndTicks: 100_000_000 },
    ]);
    assert.deepEqual(segs, [{ label: 'Skip Recap', startSec: 10, endSec: 30 }]);

    assert.equal(buildExternalPlayerUrl('vlc', 'https://cdn/a.m3u8'), 'vlc://https://cdn/a.m3u8');
    assert.equal(buildExternalPlayerUrl('mpv', 'https://cdn/a.m3u8'), 'mpv://https://cdn/a.m3u8');
    assert.match(buildExternalPlayerUrl('infuse', 'https://cdn/a.m3u8'), /^infuse:\/\/x-callback-url\/play\?url=/);
  });
});
