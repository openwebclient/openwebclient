import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clamp, inverseLerp, lerp, remap, snap } from '@openwebclient/math/scalar';

describe('@openwebclient/math/scalar', () => {
  it('clamps finite values, normalizes inverted bounds, and handles non-finite inputs', () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-3, 0, 10), 0);
    assert.equal(clamp(42, 10, 0), 10);
    assert.equal(clamp(Number.NaN, 2, 8), 2);
  });

  it('computes lerp, inverseLerp, remap, and snap deterministically', () => {
    assert.equal(lerp(10, 20, 0.25), 12.5);
    assert.equal(inverseLerp(10, 20, 15), 0.5);
    assert.equal(inverseLerp(5, 5, 5), 0);
    assert.equal(remap(50, 0, 100, 0, 1), 0.5);
    assert.equal(remap(150, 0, 100, 0, 1, true), 1);
    assert.equal(snap(23, 10), 20);
    assert.equal(snap(26, 10, 2), 22);
    assert.equal(snap(27, 10, 2), 32);
    assert.equal(snap(17, 0), 17);
  });
});
