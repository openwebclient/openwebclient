/** Parses a semantic version string (e.g. `v1.5.0-rc1`) into a non-negative `[major, minor, patch]` numeric tuple. */
export const parseSemverTuple = (version: string): [number, number, number] => {
  const cleaned = String(version || '0.0.0').trim().replace(/^v/i, '').split(/[+-]/)[0] || '0.0.0';
  const parts = cleaned.split('.').map((p) => {
    const n = Number.parseInt(p, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
};

/**
 * Compares two semver strings (`a` vs `b`) across `[major, minor, patch]`.
 * Returns `-1` if `a < b`, `0` if equal, or `1` if `a > b`.
 */
export const compareSemver = (a: string, b: string): -1 | 0 | 1 => {
  const av = parseSemverTuple(a);
  const bv = parseSemverTuple(b);
  for (let i = 0; i < 3; i += 1) {
    const ai = av[i] ?? 0;
    const bi = bv[i] ?? 0;
    if (ai < bi) return -1;
    if (ai > bi) return 1;
  }
  return 0;
};
