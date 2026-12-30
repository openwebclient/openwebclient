import type { SpatialRectLike } from './types.ts';

/** 2D point representing a rectangle center in viewport CSS pixels. */
export interface SpatialPoint {
  readonly x: number;
  readonly y: number;
}

/** Options controlling directional distance scoring. */
export interface DirectionalDistanceOptions {
  readonly orthogonalPenalty?: number;
  readonly minPrimaryDelta?: number;
}

const DEFAULT_ORTHOGONAL_PENALTY = 2.5;

const rectCenter = (rect: SpatialRectLike): SpatialPoint => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2,
});

const resolveDeltas = (
  dx: number,
  dy: number,
  dir: string,
  min: number,
): readonly [number, number] | null => {
  if (dir === 'right' && dx > min) return [dx, Math.abs(dy)];
  if (dir === 'left' && dx < -min) return [-dx, Math.abs(dy)];
  if (dir === 'down' && dy > min) return [dy, Math.abs(dx)];
  if (dir === 'up' && dy < -min) return [-dy, Math.abs(dx)];
  return null;
};

/** Scores directional distance from `from` to `to` along `direction` with orthogonal penalty (`Infinity` if outside direction). */
export const directionalDistance = (
  from: SpatialPoint,
  to: SpatialPoint,
  direction: string,
  options: DirectionalDistanceOptions = {},
): number => {
  const pair = resolveDeltas(to.x - from.x, to.y - from.y, direction, options.minPrimaryDelta ?? 0);
  if (!pair) return Infinity;
  return pair[0] + pair[1] * (options.orthogonalPenalty ?? DEFAULT_ORTHOGONAL_PENALTY);
};

/** Selects the lowest-score directional candidate from `candidates` relative to `currentRect`. */
export const findNearestRectCandidate = <T extends { rect: SpatialRectLike }>(
  currentRect: SpatialRectLike | null | undefined,
  candidates: ReadonlyArray<T>,
  direction: string,
  options: DirectionalDistanceOptions = {},
): T | null => {
  if (!currentRect || candidates.length === 0) return null;
  const origin = rectCenter(currentRect);
  let best: T | null = null;
  let bestScore = Infinity;

  for (const candidate of candidates) {
    if (candidate.rect.width === 0 && candidate.rect.height === 0) continue;
    const score = directionalDistance(origin, rectCenter(candidate.rect), direction, options);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
};
