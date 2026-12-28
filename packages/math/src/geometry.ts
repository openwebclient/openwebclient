/** Cartesian 2D point in CSS pixels. */
export interface Point2D {
  readonly x: number;
  readonly y: number;
}

/** Axis-aligned 2D rectangle in viewport or container coordinates. */
export interface Rect2D {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Cardinal directional navigation axis. */
export type DirectionalAxis = 'up' | 'down' | 'left' | 'right';

/** Configuration for orthogonal-weighted directional distance scoring. */
export interface DirectionalDistanceOptions {
  readonly orthogonalPenalty?: number;
  readonly minPrimaryDelta?: number;
}

const DEFAULT_ORTHOGONAL_PENALTY = 2.5;

/** Computes the geometric center `(x, y)` of a `Rect2D`. */
export function rectCenter(rect: Rect2D): Point2D {
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

/** Returns `true` when two positive-area `Rect2D` bounds overlap. */
export function rectsOverlap(a: Rect2D, b: Rect2D): boolean {
  if (a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) return false;
  return (
    a.left < b.left + b.width &&
    a.left + a.width > b.left &&
    a.top < b.top + b.height &&
    a.top + a.height > b.top
  );
}

/** Computes the overlapping pixel area of two `Rect2D` bounds (`0` when disjoint). */
export function rectIntersectionArea(a: Rect2D, b: Rect2D): number {
  if (!rectsOverlap(a, b)) return 0;
  const xOverlap = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
  const yOverlap = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
  return Math.max(0, xOverlap) * Math.max(0, yOverlap);
}

/**
 * Scores directional distance from `from` to `to` along `direction` with orthogonal penalty,
 * returning `Infinity` when `to` does not lie strictly in the requested direction.
 */
export function directionalDistance(
  from: Point2D,
  to: Point2D,
  direction: DirectionalAxis | string,
  options: DirectionalDistanceOptions = {},
): number {
  const penalty = options.orthogonalPenalty ?? DEFAULT_ORTHOGONAL_PENALTY;
  const minDelta = options.minPrimaryDelta ?? 0;
  const dx = to.x - from.x;
  const dy = to.y - from.y;

  let primary = 0;
  let orthogonal = 0;

  if (direction === 'right' && dx > minDelta) {
    primary = dx;
    orthogonal = Math.abs(dy);
  } else if (direction === 'left' && dx < -minDelta) {
    primary = -dx;
    orthogonal = Math.abs(dy);
  } else if (direction === 'down' && dy > minDelta) {
    primary = dy;
    orthogonal = Math.abs(dx);
  } else if (direction === 'up' && dy < -minDelta) {
    primary = -dy;
    orthogonal = Math.abs(dx);
  } else {
    return Infinity;
  }

  return primary + orthogonal * penalty;
}

/** Selects the lowest-score directional candidate from `candidates` relative to `currentRect`. */
export function findNearestRectCandidate<T extends { readonly rect: Rect2D }>(
  currentRect: Rect2D | null | undefined,
  candidates: ReadonlyArray<T>,
  direction: DirectionalAxis | string,
  options: DirectionalDistanceOptions = {},
): T | null {
  if (!currentRect || candidates.length === 0) return null;

  const origin = rectCenter(currentRect);
  let best: T | null = null;
  let bestScore = Infinity;

  for (const candidate of candidates) {
    const r = candidate.rect;
    if (r.width === 0 && r.height === 0) continue;

    const score = directionalDistance(origin, rectCenter(r), direction, options);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}
