import type { GuidedTourStorageLike } from './types.ts';

const stepsKey = (key: string): string => `${key}.steps`;

/** Reads the backwards-compatible `'1'` dismissal flag from storage. */
export const readDismissedFlag = (storage: GuidedTourStorageLike | null, key: string): boolean => {
  if (!storage || !key) return false;
  try { return storage.getItem(key) === '1'; } catch { return false; }
};

/** Persists or clears the `'1'` dismissal flag in storage. */
export const writeDismissedFlag = (storage: GuidedTourStorageLike | null, key: string, dismissed: boolean): void => {
  if (!storage || !key) return;
  try {
    if (dismissed) storage.setItem(key, '1');
    else storage.removeItem(key);
  } catch (err) { if (!err) return; }
};

/** Restores persisted completed step IDs from `${key}.steps` JSON array. */
export const readCompletedSteps = (storage: GuidedTourStorageLike | null, key: string): Set<string> => {
  if (!storage || !key) return new Set();
  try {
    const raw = storage.getItem(stepsKey(key));
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0));
  } catch {
    return new Set();
  }
};

/** Persists completed step IDs as a JSON array under `${key}.steps`. */
export const writeCompletedSteps = (storage: GuidedTourStorageLike | null, key: string, steps: ReadonlySet<string>): void => {
  if (!storage || !key) return;
  try {
    if (steps.size > 0) storage.setItem(stepsKey(key), JSON.stringify([...steps]));
    else storage.removeItem(stepsKey(key));
  } catch (err) { if (!err) return; }
};
