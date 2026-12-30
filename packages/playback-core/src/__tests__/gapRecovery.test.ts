import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findBufferedGapJumpTarget, type BufferedTimeRangesLike } from '#playback-core/gapRecovery';

const makeRanges = (pairs: ReadonlyArray<readonly [number, number]>): BufferedTimeRangesLike => ({
  length: pairs.length,
  start: (i: number) => pairs[i]?.[0] ?? 0,
  end: (i: number) => pairs[i]?.[1] ?? 0,
});

describe('findBufferedGapJumpTarget', () => {
  it('returns null for null, undefined, or empty buffered ranges', () => {
    assert.equal(findBufferedGapJumpTarget(null, 5), null);
    assert.equal(findBufferedGapJumpTarget(undefined, 5), null);
    assert.equal(findBufferedGapJumpTarget(makeRanges([]), 5), null);
  });

  it('returns null when currentTime is comfortably inside a buffered range', () => {
    const ranges = makeRanges([
      [0, 10],
      [10.4, 25],
    ]);
    assert.equal(findBufferedGapJumpTarget(ranges, 0, 0.8), null);
    assert.equal(findBufferedGapJumpTarget(ranges, 5, 0.8), null);
    assert.equal(findBufferedGapJumpTarget(ranges, 9.94, 0.8), null);
  });

  it('jumps forward across small gaps and applies 0.02s safety offset', () => {
    const ranges = makeRanges([
      [0, 10],
      [10.4, 25],
    ]);
    assert.equal(findBufferedGapJumpTarget(ranges, 10.0, 0.8), 10.42);
    assert.equal(findBufferedGapJumpTarget(ranges, 9.96, 0.8), 10.42);
  });

  it('respects exact gapJumpToleranceSec boundary and ignores backward or oversized gaps', () => {
    const ranges = makeRanges([
      [0, 5],
      [5.8, 12],
      [15, 20],
    ]);
    // Exact tolerance boundary: 5.8 - 5.0 = 0.8 <= 0.8 -> jumps
    assert.equal(findBufferedGapJumpTarget(ranges, 5.0, 0.8), 5.82);
    // Slightly outside tolerance: 5.8 - 5.0 = 0.8 > 0.79 -> null
    assert.equal(findBufferedGapJumpTarget(ranges, 5.0, 0.79), null);
    // Oversized gap (15 - 12 = 3.0 > 0.8) -> null
    assert.equal(findBufferedGapJumpTarget(ranges, 12.0, 0.8), null);
    // Behind first range by more than tolerance -> null
    assert.equal(findBufferedGapJumpTarget(ranges, -2, 0.8), null);
  });

  it('selects the earliest forward candidate when multiple ranges fall within tolerance', () => {
    const ranges = makeRanges([
      [10.6, 12],
      [10.3, 10.5],
    ]);
    assert.equal(findBufferedGapJumpTarget(ranges, 10.0, 0.8), 10.32);
  });
});
