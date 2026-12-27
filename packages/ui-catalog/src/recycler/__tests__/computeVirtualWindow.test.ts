import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeVirtualWindow } from '../computeVirtualWindow.ts';

describe('recycler/computeVirtualWindow', () => {
  it('handles empty lists and computes visible slice bounds with overscan', () => {
    assert.deepEqual(computeVirtualWindow({ totalItems: 0 }), {
      startIndex: 0,
      endIndex: -1,
      visibleCount: 0,
      offsetPx: 0,
      totalWidthPx: 0,
    });

    const win = computeVirtualWindow({
      totalItems: 100,
      itemSize: 200,
      viewportSize: 600,
      scrollOffset: 800,
      overscan: 1,
    });
    assert.equal(win.startIndex, 3);
    assert.equal(win.endIndex, 8);
    assert.equal(win.visibleCount, 6);
    assert.equal(win.offsetPx, 600);
    assert.equal(win.totalWidthPx, 20000);
  });
});
