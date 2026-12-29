/** Normalized EPG program entry with millisecond timing bounds and active-airing status. */
export interface NormalizedEpgProgram {
  readonly id: string;
  readonly title: string;
  readonly channelId: string | null;
  readonly startIso: string | null;
  readonly endIso: string | null;
  readonly startMs: number | null;
  readonly endMs: number | null;
  readonly durationSec: number;
  readonly isAiringNow: boolean;
  readonly overview: string;
  readonly raw: Readonly<Record<string, unknown>>;
}

const readStr = (obj: object, key: string): string | null => {
  const val = Reflect.get(obj, key);
  return typeof val === 'string' && val.length > 0 ? val : null;
};

const parseIsoMs = (iso: string | null): number | null => {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
};

/** Normalizes a Jellyfin `/LiveTv/Programs` entry with timing bounds and `isAiringNow`. */
export const normalizeEpgProgram = (rawInput: unknown, nowMs = Date.now()): NormalizedEpgProgram => {
  const raw = rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
    ? Object.fromEntries(Object.entries(rawInput))
    : {};
  const startIso = readStr(raw, 'StartDate') ?? readStr(raw, 'startIso');
  const endIso = readStr(raw, 'EndDate') ?? readStr(raw, 'endIso');
  const startMs = parseIsoMs(startIso);
  const endMs = parseIsoMs(endIso);
  const durationSec = startMs !== null && endMs !== null && endMs > startMs ? Math.round((endMs - startMs) / 1000) : 0;

  return {
    id: readStr(raw, 'Id') ?? readStr(raw, 'id') ?? '',
    title: readStr(raw, 'Name') ?? readStr(raw, 'title') ?? 'Program',
    channelId: readStr(raw, 'ChannelId') ?? readStr(raw, 'channelId'),
    startIso,
    endIso,
    startMs,
    endMs,
    durationSec,
    isAiringNow: startMs !== null && endMs !== null && nowMs >= startMs && nowMs < endMs,
    overview: readStr(raw, 'Overview') ?? '',
    raw,
  };
};
