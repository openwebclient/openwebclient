import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeScrollSnapOffset,
  computeVirtualWindowRange,
  easeInOutCubic,
  easeOutCubic,
  interpolateScrollOffset,
} from '@openwebclient/math/scroll';

describe('@openwebclient/math/scroll', () => {
  it('computes virtual window range with overscan and empty bounds safely', () => {
    assert.deepEqual(computeVirtualWindowRange({ totalItems: 0 }), {
      startIndex: 0,
      endIndex: -1,
      visibleCount: 0,
      offsetPx: 0,
      totalSizePx: 0,
    });

    const win = computeVirtualWindowRange({
      totalItems: 1000,
      itemSize: 200,
      viewportSize: 1000,
      scrollOffset: 2000,
      overscan: 2,
    });
    assert.equal(win.startIndex, 8);
    assert.equal(win.endIndex, 17);
    assert.equal(win.visibleCount, 10);
    assert.equal(win.offsetPx, 1600);
    assert.equal(win.totalSizePx, 200_000);
  });

  it('snaps scroll offsets and interpolates easing curves cleanly', () => {
    assert.equal(computeScrollSnapOffset(260, 200, 1000), 200);
    assert.equal(computeScrollSnapOffset(980, 200, 900), 900);
    assert.equal(computeScrollSnapOffset(150, 0, 500), 150);

    assert.equal(easeOutCubic(0), 0);
    assert.equal(easeOutCubic(1), 1);
    assert.equal(easeInOutCubic(0.5), 0.5);
    assert.ok(interpolateScrollOffset(0, 100, 0.5) > 50);
  });
});
