import { clamp, lerp } from './scalar.ts';

/** Minimal reward/impression counters accepted by UCB1 scoring helpers. */
export interface Ucb1ArmLike {
  readonly rewards: number;
  readonly impressions: number;
}

/** Computes an Exponentially Weighted Moving Average step with `alpha` clamped to `[0, 1]`. */
export function ewma(previous: number, sample: number, alpha: number): number {
  if (!Number.isFinite(sample)) return previous;
  if (!Number.isFinite(previous)) return sample;
  const a = clamp(alpha, 0, 1);
  return previous * (1 - a) + sample * a;
}

/** Computes the linear-interpolated quantile `q` in `[0, 1]` over finite numbers (`0` when empty). */
export function quantile(values: ReadonlyArray<number>, q: number): number {
  const sorted = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (sorted.length === 0) return 0;

  const p = clamp(q, 0, 1);
  const pos = p * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);

  const loVal = sorted[lo] ?? 0;
  const hiVal = sorted[hi] ?? loVal;
  return lo === hi ? loVal : lerp(loVal, hiVal, pos - lo);
}

/** Computes the linear-interpolated `p`-th percentile (`0..100`) over finite numbers. */
export function percentile(values: ReadonlyArray<number>, p: number): number {
  return quantile(values, clamp(p, 0, 100) / 100);
}

/** Draws a normal random sample `N(mean, stdDev^2)` using the Box-Muller transform. */
export function sampleNormal(
  rng: () => number = Math.random,
  mean = 0,
  stdDev = 1,
): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * stdDev;
}

/** Draws a sample from `Gamma(shape, 1)` via Marsaglia-Tsang with shape-boost for `shape < 1`. */
export function sampleGamma(shape: number, rng: () => number = Math.random): number {
  if (!Number.isFinite(shape) || shape <= 0) return 1e-6;
  if (shape < 1) {
    const u = Math.max(1e-12, rng());
    return sampleGamma(shape + 1, rng) * Math.pow(u, 1 / shape);
  }

  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);

  for (let attempt = 0; attempt < 32; attempt += 1) {
    const x = sampleNormal(rng);
    const v = Math.pow(1 + c * x, 3);
    if (v <= 0) continue;

    const u = Math.max(1e-12, rng());
    if (u < 1 - 0.0331 * Math.pow(x, 4)) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }

  return Math.max(1e-6, shape);
}

/** Draws a sample from `Beta(alpha, beta)` via the Marsaglia-Tsang Gamma ratio. */
export function sampleBeta(
  alpha: number,
  beta: number,
  rng: () => number = Math.random,
): number {
  const x = sampleGamma(Math.max(0.01, alpha), rng);
  const y = sampleGamma(Math.max(0.01, beta), rng);
  return x / (x + y);
}

/** Computes the Upper Confidence Bound (UCB1) score (`Infinity` when `impressions <= 0`). */
export function ucb1Score(
  rewards: number,
  impressions: number,
  totalImpressions: number,
  explorationC = Math.SQRT2,
): number {
  if (impressions <= 0) return Infinity;
  const total = Math.max(1, totalImpressions);
  return rewards / impressions + explorationC * Math.sqrt(Math.log(total + 1) / impressions);
}

/** Returns the index of the highest-scoring UCB1 arm (`-1` when `arms` is empty). */
export function selectUcb1Index(
  arms: ReadonlyArray<Ucb1ArmLike>,
  explorationC = Math.SQRT2,
): number {
  if (arms.length === 0) return -1;

  let totalImpressions = 0;
  for (let i = 0; i < arms.length; i += 1) {
    const arm = arms[i];
    if (!arm || arm.impressions <= 0) return i;
    totalImpressions += arm.impressions;
  }

  let bestIdx = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < arms.length; i += 1) {
    const arm = arms[i];
    if (!arm) continue;
    const score = ucb1Score(arm.rewards, arm.impressions, totalImpressions, explorationC);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return bestIdx;
}
