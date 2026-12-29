import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findBufferedGapJumpTarget } from '#playback-core/gapRecovery';

describe('findBufferedGapJumpTarget', () => {
  it('returns null when inside a buffered range or outside tolerance, and jumps forward across small gaps', () => {
    const ranges = {
      length: 2,
      start: (i: number) => (i === 0 ? 0 : 10.4),
      end: (i: number) => (i === 0 ? 10 : 25),
    };

    assert.equal(findBufferedGapJumpTarget(null, 5), null);
    assert.equal(findBufferedGapJumpTarget(ranges, 5, 0.8), null);
    assert.equal(findBufferedGapJumpTarget(ranges, 10.0, 0.8), 10.42);
    assert.equal(findBufferedGapJumpTarget(ranges, 10.0, 0.2), null);
  });
});
