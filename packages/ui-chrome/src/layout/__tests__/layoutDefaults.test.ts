import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LAYOUT_DEFAULTS } from '../layoutDefaults.ts';
import { DEFAULT_SCALE_RANGE, sampleContinuousScaleSteps } from '../displayMatrix.ts';

describe('LAYOUT_DEFAULTS', () => {
  it('freezes canonical sweep steps and scale range', () => {
    assert.equal(Object.isFrozen(LAYOUT_DEFAULTS), true);
    assert.equal(Object.isFrozen(LAYOUT_DEFAULTS.scaleRange), true);
    assert.equal(LAYOUT_DEFAULTS.sweepSteps, 11);
    assert.deepEqual(LAYOUT_DEFAULTS.scaleRange, DEFAULT_SCALE_RANGE);
  });

  it('uses LAYOUT_DEFAULTS.sweepSteps as default step count for sampleContinuousScaleSteps', () => {
    const samples = sampleContinuousScaleSteps();
    assert.equal(samples.length, LAYOUT_DEFAULTS.sweepSteps);
  });
});
