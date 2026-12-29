import { sampleBeta, ucb1Score } from '@build-once-spa/math/stats';
import { fnv1aHash } from '@openwebclient/primitives/hash';
import type { ExperimentArmConfig, ExperimentDefinition } from './types.ts';

export { fnv1aHash, sampleBeta };

/** Mutable per-arm posterior/reward state tracked internally by the bandit allocator. */
export interface MutableArmState {
  readonly config: ExperimentArmConfig;
  impressions: number;
  rewards: number;
  alpha: number;
  beta: number;
}

/** Selects an arm deterministically by normalized weight using FNV-1a bucketing. */
export const selectDeterministicArm = (
  experimentId: string,
  subjectId: string,
  arms: readonly MutableArmState[],
): MutableArmState => {
  const fallback = arms[arms.length - 1];
  if (!fallback) throw new RangeError('selectDeterministicArm requires at least one arm.');

  const weights = arms.map((a) => (typeof a.config.weight === 'number' && a.config.weight > 0 ? a.config.weight : 1));
  const total = weights.reduce((sum, w) => sum + w, 0);
  const bucket = (fnv1aHash(`${experimentId}:${subjectId}`) / 0x100000000) * total;

  let cursor = 0;
  for (let i = 0; i < arms.length; i += 1) {
    cursor += weights[i] ?? 1;
    const candidate = arms[i];
    if (bucket < cursor && candidate) return candidate;
  }

  return fallback;
};

/** Chooses an experiment arm according to the configured A/B or multi-armed bandit strategy. */
export const selectBanditArm = (
  def: ExperimentDefinition,
  subjectId: string,
  arms: readonly MutableArmState[],
  rng: () => number,
): MutableArmState => {
  const firstArm = arms[0];
  if (!firstArm) throw new RangeError('selectBanditArm requires at least one arm.');

  if (arms.length === 1 || def.algorithm === 'deterministic-ab') {
    return selectDeterministicArm(def.id, subjectId, arms);
  }

  const pickRandomArm = (): MutableArmState =>
    arms[Math.floor(rng() * arms.length) % arms.length] ?? firstArm;

  const floor = Math.max(0, Math.min(0.5, def.minExplorationFloor ?? 0.05));
  if (floor > 0 && rng() < floor) {
    return pickRandomArm();
  }

  if (def.algorithm === 'epsilon-greedy') {
    const eps = Math.max(0, Math.min(1, def.epsilon ?? 0.1));
    if (rng() < eps) return pickRandomArm();

    return arms.reduce((best, cur) => {
      const bestMean = best.impressions > 0 ? best.rewards / best.impressions : 0;
      const curMean = cur.impressions > 0 ? cur.rewards / cur.impressions : 0;
      return curMean > bestMean ? cur : best;
    });
  }

  if (def.algorithm === 'ucb1') {
    const totalImpressions = arms.reduce((sum, a) => sum + a.impressions, 0);
    const unplayed = arms.find((a) => a.impressions === 0);
    if (unplayed) return unplayed;

    const c = def.ucbExplorationC ?? Math.SQRT2;
    return arms.reduce((best, cur) =>
      ucb1Score(cur.rewards, cur.impressions, totalImpressions, c) >
      ucb1Score(best.rewards, best.impressions, totalImpressions, c)
        ? cur
        : best,
    );
  }

  // Default: Beta-Bernoulli Thompson Sampling
  let bestArm = firstArm;
  let bestDraw = -1;
  for (const arm of arms) {
    const draw = sampleBeta(arm.alpha, arm.beta, rng);
    if (draw > bestDraw) {
      bestDraw = draw;
      bestArm = arm;
    }
  }

  return bestArm;
};
