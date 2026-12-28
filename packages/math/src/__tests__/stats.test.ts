import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ewma,
  percentile,
  quantile,
  sampleBeta,
  sampleGamma,
  sampleNormal,
  selectUcb1Index,
  ucb1Score,
} from '@openwebclient/math/stats';

describe('@openwebclient/math/stats', () => {
  it('computes EWMA, quantiles, and percentiles cleanly', () => {
    assert.equal(ewma(100, 200, 0.25), 125);
    assert.equal(ewma(100, Number.NaN, 0.5), 100);
    assert.equal(ewma(Number.NaN, 42, 0.5), 42);

    assert.equal(quantile([], 0.5), 0);
    assert.equal(quantile([40, 10, 30, 20], 0.5), 25);
    assert.equal(percentile([10, 20, 30, 40, 50], 95), 48);
  });

  it('samples Normal/Gamma/Beta distributions and scores UCB1 arms', () => {
    const seq = [0.25, 0.75, 0.5, 0.35, 0.85, 0.45];
    let idx = 0;
    const rng = (): number => {
      const val = seq[idx % seq.length] ?? 0.5;
      idx += 1;
      return val;
    };

    assert.ok(Number.isFinite(sampleNormal(rng, 10, 2)));
    assert.ok(sampleGamma(0.5, rng) > 0);
    assert.equal(sampleGamma(-1, rng), 1e-6);

    const betaDraw = sampleBeta(4, 2, rng);
    assert.ok(betaDraw >= 0 && betaDraw <= 1);

    assert.equal(ucb1Score(0, 0, 10), Infinity);
    assert.ok(ucb1Score(8, 10, 20) > ucb1Score(2, 10, 20));
    assert.equal(selectUcb1Index([]), -1);
    assert.equal(selectUcb1Index([{ rewards: 5, impressions: 10 }, { rewards: 0, impressions: 0 }]), 1);
    assert.equal(selectUcb1Index([{ rewards: 2, impressions: 10 }, { rewards: 8, impressions: 10 }]), 1);
  });
});
