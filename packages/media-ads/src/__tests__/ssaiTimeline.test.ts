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

  it('filters negative ranges, normalizes overlapping/subsumed pods, and snaps seeks inside/into unwatched pods', () => {
    const tl = createSsaiTimeline([
      { id: 'neg-partial', startSec: -10, endSec: 5 },
      { id: 'neg-full', startSec: -20, endSec: -5 },
      { id: 'pod-a', startSec: 10, endSec: 30 },
      { id: 'subsumed', startSec: 15, endSec: 25 },
      { id: 'pod-b', startSec: 20, endSec: 40 },
    ]);

    assert.equal(tl.ranges.length, 2);
    assert.equal(tl.ranges[0]?.id, 'pod-a');
    assert.equal(tl.ranges[1]?.id, 'pod-b');
    assert.equal(tl.ranges[1]?.startSec, 30);

    // Union ad duration is [10, 40] = 30s (never double-counted)
    assert.equal(tl.getContentDuration(100), 70);
    assert.equal(tl.streamToContentTime(50), 20);
    assert.equal(tl.contentToStreamTime(10), 40);

    // Seeking while inside an unwatched pod snaps back to fromStreamSec
    const insideSnap = tl.clampSeekOutsideAdBreak(15, 60);
    assert.equal(insideSnap.streamSec, 15);
    assert.equal(insideSnap.blockedByAd?.id, 'pod-a');

    // Seeking backward directly into an unwatched pod snaps to pod start
    const backSnap = tl.clampSeekOutsideAdBreak(60, 35);
    assert.equal(backSnap.streamSec, 30);
    assert.equal(backSnap.blockedByAd?.id, 'pod-b');
  });
});
