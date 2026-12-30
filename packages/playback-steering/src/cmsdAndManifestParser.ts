import type {
  CmsdServerHints,
  ContentSteeringDirective,
  ParsedSteeringManifest,
  PathwayCloningEntry,
} from './types.ts';

/** Parses HLS `#EXT-X-CONTENT-STEERING` or DASH `<ContentSteering>` tags from a manifest string. */
export const parseContentSteeringManifest = (manifestText: string): ContentSteeringDirective | null => {
  const raw = String(manifestText || '');
  if (!raw) return null;

  const hlsMatch = /#EXT-X-CONTENT-STEERING:([^\r\n]+)/i.exec(raw);
  if (hlsMatch?.[1]) {
    const attrs = hlsMatch[1];
    const uri = /SERVER-URI="([^"]+)"/i.exec(attrs)?.[1]?.trim() || '';
    const pathway = /PATHWAY-ID="([^"]+)"/i.exec(attrs)?.[1]?.trim() || null;
    if (!uri) return null;

    return Object.freeze({ serverUri: uri, defaultPathwayId: pathway, queryBeforeStart: false });
  }

  const dashMatch = /<ContentSteering\b([^>]*)>([^<]*)<\/ContentSteering>/i.exec(raw);
  if (dashMatch) {
    const attrs = dashMatch[1] ?? '';
    const uri = (dashMatch[2] ?? '').trim();
    const pathway = /defaultServiceLocation="([^"]+)"/i.exec(attrs)?.[1]?.trim() || null;
    const queryBeforeStart = /queryBeforeStart="true"/i.test(attrs);
    if (!uri) return null;

    return Object.freeze({ serverUri: uri, defaultPathwayId: pathway, queryBeforeStart });
  }

  return null;
};

const parseDictionaryTokens = (header: string): Map<string, string> => {
  const tokens = new Map<string, string>();
  for (const part of header.split(',')) {
    for (const seg of part.split(';')) {
      const trimmed = seg.trim();
      if (!trimmed) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) tokens.set(trimmed, 'true');
      else tokens.set(trimmed.slice(0, eq).trim(), trimmed.slice(eq + 1).trim().replace(/^"|"$/g, ''));
    }
  }

  return tokens;
};

const toNonNegativeFinite = (val: string | undefined): number | undefined => {
  if (val === undefined || val.trim() === '') return undefined;
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Parses CTA-5006 `CMSD-Static` and `CMSD-Dynamic` HTTP response headers into structured ABR/CDN hints. */
export const parseCmsdHeaders = (headers: {
  cmsdStatic?: string | null;
  cmsdDynamic?: string | null;
}): CmsdServerHints => {
  const combined = [headers.cmsdStatic, headers.cmsdDynamic].filter(Boolean).join(',');
  if (!combined) return Object.freeze({});

  const tokens = parseDictionaryTokens(combined);
  const encodedBitrateKbps = toNonNegativeFinite(tokens.get('br'));
  const estimatedThroughputKbps = toNonNegativeFinite(tokens.get('etp'));
  const maxSuggestedBitrateKbps = toNonNegativeFinite(tokens.get('mb'));

  const responseDelayMs = toNonNegativeFinite(tokens.get('rd'));
  const rttMs = toNonNegativeFinite(tokens.get('rtt'));
  const deadlineMs = toNonNegativeFinite(tokens.get('dl'));
  const hasHint = tokens.has('etp') || tokens.has('rd') || tokens.has('rtt') || tokens.has('dl') || tokens.has('mb');
  const cacheHit = tokens.has('n') ? false : hasHint ? true : undefined;

  return Object.freeze({
    ...(encodedBitrateKbps !== undefined ? { encodedBitrateKbps } : {}),
    ...(estimatedThroughputKbps !== undefined ? { estimatedThroughputKbps } : {}),
    ...(maxSuggestedBitrateKbps !== undefined ? { maxSuggestedBitrateKbps } : {}),
    ...(responseDelayMs !== undefined ? { responseDelayMs } : {}),
    ...(rttMs !== undefined ? { rttMs } : {}),
    ...(deadlineMs !== undefined ? { deadlineMs } : {}),
    ...(cacheHit !== undefined ? { cacheHit } : {}),
  });
};

const isPlainRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null && !Array.isArray(val);

const parseCloningEntries = (rawCloning: unknown): PathwayCloningEntry[] => {
  if (!Array.isArray(rawCloning)) return [];
  const entries: PathwayCloningEntry[] = [];

  for (const item of rawCloning) {
    if (!isPlainRecord(item)) continue;
    const baseId = typeof item['BASE-ID'] === 'string' ? item['BASE-ID'].trim() : '';
    const id = typeof item['ID'] === 'string' ? item['ID'].trim() : '';
    if (!baseId || !id) continue;

    const uriRep = isPlainRecord(item['URI-REPLACEMENT']) ? item['URI-REPLACEMENT'] : undefined;
    const host = uriRep && typeof uriRep['HOST'] === 'string' ? uriRep['HOST'].trim() : '';
    entries.push(host ? { 'BASE-ID': baseId, ID: id, 'URI-REPLACEMENT': { HOST: host } } : { 'BASE-ID': baseId, ID: id });
  }

  return entries;
};

/** Parses a dynamic Content Steering JSON response into priority list, TTL, cloning, and reload URI. */
export const parseSteeringManifestJson = (raw: unknown): ParsedSteeringManifest | null => {
  if (!isPlainRecord(raw)) return null;
  const version = raw['VERSION'];
  if (version !== undefined && version !== 1) return null;

  const rawPriority = raw['PATHWAY-PRIORITY'];
  const priority = Array.isArray(rawPriority)
    ? rawPriority.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];
  if (priority.length === 0) return null;

  const rawReload = raw['RELOAD-URI'];
  const reloadUri = typeof rawReload === 'string' && rawReload.trim().length > 0 ? rawReload.trim() : undefined;
  const rawTtl = raw['TTL'];
  const ttlSeconds = typeof rawTtl === 'number' && Number.isFinite(rawTtl) && rawTtl >= 0 ? rawTtl : undefined;
  const cloning = parseCloningEntries(raw['PATHWAY-CLONING']);

  return {
    priority,
    ...(reloadUri !== undefined ? { reloadUri } : {}),
    ...(ttlSeconds !== undefined ? { ttlSeconds } : {}),
    ...(cloning.length > 0 ? { cloning } : {}),
  };
};

/** Computes a bounded `[0, 100+]` CDN pathway health score from rolling error, latency, throughput, and stall stats. */
export const computeCdnPathwayScore = (
  state: { requests: number; errors: number; avgTtfbMs: number; ewmaThroughputKbps: number; stallCount: number; priorityRank: number; penalizedUntilMs: number },
  nowMs: number,
): number => {
  const errRate = state.requests > 0 ? state.errors / state.requests : 0;
  const penalty = nowMs < state.penalizedUntilMs ? 60 : 0;
  const latencyPenalty = Math.min(30, state.avgTtfbMs / 40);
  const throughputBonus = Math.min(20, state.ewmaThroughputKbps / 1500);
  const stallPenalty = Math.min(30, state.stallCount * 10);
  const priorityBonus = Math.max(0, 10 - state.priorityRank * 2);

  return Math.max(0, Number((100 - errRate * 100 - latencyPenalty - stallPenalty - penalty + throughputBonus + priorityBonus).toFixed(2)));
};
