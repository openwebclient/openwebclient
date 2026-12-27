import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSsaiTimeline } from '#src/ssaiTimeline';

describe('createSsaiTimeline', () => {
  it('translates SSAI content <-> stream timestamps and blocks scrubbing past unwatched mid-rolls', () => {
    const tl = createSsaiTimeline([
      { id: 'pre', startSec: 0, endSec: 15 },
      { id: 'mid', startSec: 115, endSec: 145 },
    ]);
    assert.equal(tl.contentToStreamTime(0), 15);
    assert.equal(tl.contentToStreamTime(100), 145);
    assert.equal(tl.streamToContentTime(15), 0);
    assert.equal(tl.streamToContentTime(160), 115);
    assert.equal(tl.getContentDuration(345), 300);

    tl.markRangeWatched('pre');
    const blocked = tl.clampSeekOutsideAdBreak(50, 200);
    assert.equal(blocked.blockedByAd?.id, 'mid');
    assert.equal(blocked.streamSec, 115);

    tl.markRangeWatched('mid');
    const allowed = tl.clampSeekOutsideAdBreak(50, 200);
    assert.equal(allowed.blockedByAd, null);
    assert.equal(allowed.streamSec, 200);
  });
});
