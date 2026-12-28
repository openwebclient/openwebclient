/** Clamps `value` to `[min, max]`, normalizing inverted bounds and falling back to `lo` for non-finite inputs. */
export function clamp(value: number, min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  if (!Number.isFinite(value)) return lo;
  return Math.min(hi, Math.max(lo, value));
}

/** Linearly interpolates between `start` and `end` by factor `t`. */
export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

/** Computes the normalized factor `t` of `value` within `[start, end]` (returns `0` when `start === end`). */
export function inverseLerp(start: number, end: number, value: number): number {
  const span = end - start;
  if (span === 0 || !Number.isFinite(value) || !Number.isFinite(span)) return 0;
  return (value - start) / span;
}

/** Maps `value` from `[inMin, inMax]` into `[outMin, outMax]`, optionally clamping to output bounds. */
export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
  clampOutput = false,
): number {
  const rawT = inverseLerp(inMin, inMax, value);
  const t = clampOutput ? clamp(rawT, 0, 1) : rawT;
  return lerp(outMin, outMax, t);
}

/** Snaps `value` to the nearest multiple of `step` offset from `origin` (default `0`). */
export function snap(value: number, step: number, origin = 0): number {
  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0) return value;
  const base = Number.isFinite(origin) ? origin : 0;
  return base + Math.round((value - base) / step) * step;
}
