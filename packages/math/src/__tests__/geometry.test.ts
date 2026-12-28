import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  directionalDistance,
  findNearestRectCandidate,
  rectCenter,
  rectIntersectionArea,
  rectsOverlap,
} from '@openwebclient/math/geometry';

describe('@openwebclient/math/geometry', () => {
  it('computes rect center, AABB overlap, and intersection area', () => {
    const a = { left: 0, top: 0, width: 100, height: 50 };
    const b = { left: 50, top: 25, width: 100, height: 50 };
    const c = { left: 200, top: 0, width: 50, height: 50 };

    assert.deepEqual(rectCenter(a), { x: 50, y: 25 });
    assert.equal(rectsOverlap(a, b), true);
    assert.equal(rectsOverlap(a, c), false);
    assert.equal(rectIntersectionArea(a, b), 50 * 25);
    assert.equal(rectIntersectionArea(a, c), 0);
    assert.equal(rectsOverlap(a, { left: 0, top: 0, width: 0, height: 10 }), false);
  });

  it('scores directional distance with orthogonal penalty and finds nearest candidate', () => {
    const origin = { x: 0, y: 0 };
    const aligned = { x: 100, y: 0 };
    const diagonal = { x: 80, y: 40 };

    assert.equal(directionalDistance(origin, aligned, 'right'), 100);
    assert.equal(directionalDistance(origin, diagonal, 'right', { orthogonalPenalty: 2.5 }), 180);
    assert.equal(directionalDistance(origin, aligned, 'left'), Infinity);

    const current = { left: 0, top: 0, width: 100, height: 50 };
    const candidates = [
      { id: 'diag', rect: { left: 110, top: 80, width: 100, height: 50 } },
      { id: 'row', rect: { left: 140, top: 0, width: 100, height: 50 } },
      { id: 'empty', rect: { left: 20, top: 0, width: 0, height: 0 } },
    ];
    assert.equal(findNearestRectCandidate(current, candidates, 'right', { orthogonalPenalty: 2.75 })?.id, 'row');
    assert.equal(findNearestRectCandidate(null, candidates, 'right'), null);
  });
});
