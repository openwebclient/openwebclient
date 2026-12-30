import type { MutablePathwayState, PathwayCloningEntry } from './types.ts';

/** Resolves an optional relative `RELOAD-URI` against the previous steering endpoint URL. */
export const resolveReloadUri = (reloadUri: string, baseSteeringUrl: string): string => {
  try {
    return new URL(reloadUri, baseSteeringUrl).toString();
  } catch {
    return reloadUri;
  }
};

const replaceUrlHost = (baseUrl: string, nextHost: string): string => {
  try {
    const parsed = new URL(baseUrl);
    parsed.host = nextHost;
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return baseUrl;
  }
};

/** Materializes `PATHWAY-CLONING` entries into pathway state map without overwriting existing IDs. */
export const applyPathwayCloning = (
  states: Map<string, MutablePathwayState>,
  cloning: readonly PathwayCloningEntry[] | undefined,
): void => {
  if (!cloning || cloning.length === 0) return;

  for (const entry of cloning) {
    const baseState = states.get(entry['BASE-ID']);
    if (!baseState || states.has(entry.ID)) continue;

    const hostOverride = entry['URI-REPLACEMENT']?.HOST?.trim();
    const clonedBaseUrl = hostOverride ? replaceUrlHost(baseState.cfg.baseUrl, hostOverride) : baseState.cfg.baseUrl;
    const clonedCfg = baseState.cfg.priority !== undefined
      ? { id: entry.ID, baseUrl: clonedBaseUrl, priority: baseState.cfg.priority }
      : { id: entry.ID, baseUrl: clonedBaseUrl };

    states.set(entry.ID, {
      cfg: Object.freeze(clonedCfg),
      priorityRank: baseState.priorityRank,
      requests: 0,
      errors: 0,
      consecutiveErrors: 0,
      avgTtfbMs: baseState.avgTtfbMs,
      ewmaThroughputKbps: baseState.ewmaThroughputKbps,
      stallCount: 0,
      penalizedUntilMs: 0,
    });
  }
};
