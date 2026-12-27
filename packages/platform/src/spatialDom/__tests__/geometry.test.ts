import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { collectFocusableElements, findNearestRectInDirection } from '#src/spatialDom/geometry';

describe('spatialDom/geometry', () => {
  it('collects visible focusable elements and finds nearest directional rect', () => {
    const left = {
      id: 'left',
      matches: () => true,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 50 }),
    };
    const right = {
      id: 'right',
      matches: () => true,
      getBoundingClientRect: () => ({ left: 140, top: 0, width: 100, height: 50 }),
    };
    const root = { querySelectorAll: () => [left, right] };

    assert.equal(collectFocusableElements(root).length, 2);
    const nearest = findNearestRectInDirection(
      left.getBoundingClientRect(),
      [{ element: right, rect: right.getBoundingClientRect() }],
      'right',
    );
    assert.equal(nearest?.element, right);
  });
});
