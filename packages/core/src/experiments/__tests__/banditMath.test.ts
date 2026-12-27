import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  fnv1aHash,
  sampleBeta,
  selectBanditArm,
  selectDeterministicArm,
  type MutableArmState,
} from '#core/experiments/banditMath';

function makeArms(): MutableArmState[] {
  return [
    { config: { id: 'control', weight: 1 }, impressions: 10, rewards: 2, alpha: 3, beta: 9 },
    { config: { id: 'variant-a', weight: 1 }, impressions: 10, rewards: 8, alpha: 9, beta: 3 },
  ];
}

describe('banditMath', () => {
  it('should compute deterministic FNV-1a hashes and sticky deterministic arm selection', () => {
    assert.equal(fnv1aHash('exp:user-1'), fnv1aHash('exp:user-1'));
    assert.notEqual(fnv1aHash('exp:user-1'), fnv1aHash('exp:user-2'));

    const arms = makeArms();
    const first = selectDeterministicArm('hero-test', 'user-42', arms);
    const second = selectDeterministicArm('hero-test', 'user-42', arms);
    assert.equal(first.config.id, second.config.id);
  });

  it('should sample Beta distributions in [0, 1] and select arms for epsilon-greedy, ucb1, and thompson-sampling', () => {
    const sample = sampleBeta(4, 2, () => 0.5);
    assert.ok(sample >= 0 && sample <= 1);

    const arms = makeArms();
    const greedy = selectBanditArm(
      { id: 'e1', algorithm: 'epsilon-greedy', arms: arms.map((a) => a.config), epsilon: 0, minExplorationFloor: 0 },
      'u1',
      arms,
      () => 0.9,
    );
    assert.equal(greedy.config.id, 'variant-a');

    const ucb = selectBanditArm(
      { id: 'e2', algorithm: 'ucb1', arms: arms.map((a) => a.config), minExplorationFloor: 0 },
      'u1',
      arms,
      () => 0.5,
    );
    assert.equal(ucb.config.id, 'variant-a');

    const ts = selectBanditArm(
      { id: 'e3', algorithm: 'thompson-sampling', arms: arms.map((a) => a.config), minExplorationFloor: 0 },
      'u1',
      arms,
      () => 0.5,
    );
    assert.ok(ts.config.id === 'control' || ts.config.id === 'variant-a');
  });
});
