import { normalizeMediaItem, type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { MediaItem } from '@openwebclient/data-types/media';

const readStringMap = (obj: object, key: string): Record<string, string> => {
  const raw = Reflect.get(obj, key);
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string') out[k] = v;
  }
  return out;
};

const readStringList = (obj: object, key: string): string[] => {
  const raw = Reflect.get(obj, key);
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
};

/** Attaches real Jellyfin Primary/Backdrop artwork URLs, episode numbering, and watched progress. */
export const enrichJellyfinItem = (origin: string, raw: RawMediaItemInput): MediaItem => {
  const base = normalizeMediaItem(raw);
  const rawId = Reflect.get(raw, 'Id');
  const id = String(typeof rawId === 'string' || typeof rawId === 'number' ? rawId : (raw.id ?? base.id));
  const imageTags = readStringMap(raw, 'ImageTags');
  const backdropTags = readStringList(raw, 'BackdropImageTags');

  const rawUserData = Reflect.get(raw, 'UserData');
  const userData = rawUserData && typeof rawUserData === 'object' ? rawUserData : null;

  const rawPrimaryTag = Reflect.get(raw, 'PrimaryImageTag');
  const primaryTag = imageTags['Primary'] ?? (typeof rawPrimaryTag === 'string' ? rawPrimaryTag : undefined);
  const backdropTag = backdropTags[0];
  const rawSeriesId = Reflect.get(raw, 'SeriesId');
  const seriesId = typeof rawSeriesId === 'string' ? rawSeriesId : null;

  const posterUrl = origin && id && (primaryTag || !base.posterUrl)
    ? `${origin}/Items/${encodeURIComponent(id)}/Images/Primary?fillWidth=480&quality=90${primaryTag ? `&tag=${encodeURIComponent(primaryTag)}` : ''}`
    : base.posterUrl;

  const backdropOwner = backdropTag ? id : seriesId;
  const backdropUrl = origin && backdropOwner
    ? `${origin}/Items/${encodeURIComponent(backdropOwner)}/Images/Backdrop/0?fillWidth=1280&quality=88${backdropTag ? `&tag=${encodeURIComponent(backdropTag)}` : ''}`
    : base.backdropUrl;

  const rawTicks = Reflect.get(raw, 'RunTimeTicks');
  const runtimeTicks = typeof rawTicks === 'number' ? rawTicks : 0;
  const durationSec = runtimeTicks > 0 ? Math.round(runtimeTicks / 10_000_000) : base.durationSec;

  const rawPct = userData ? Reflect.get(userData, 'PlayedPercentage') : undefined;
  const progressPct = typeof rawPct === 'number' ? Math.min(100, Math.max(0, Math.round(rawPct))) : 0;
  const rawEp = Reflect.get(raw, 'IndexNumber');
  const rawSeason = Reflect.get(raw, 'ParentIndexNumber');

  return {
    ...base,
    ...(posterUrl !== undefined ? { posterUrl } : {}),
    ...(backdropUrl !== undefined ? { backdropUrl } : {}),
    durationSec,
    durationLabel: durationSec > 0 ? `${Math.max(1, Math.round(durationSec / 60))}m` : base.durationLabel,
    watched: Boolean(userData ? Reflect.get(userData, 'Played') : false),
    progressPct,
    ...(typeof rawEp === 'number' ? { episodeNumber: rawEp } : {}),
    ...(typeof rawSeason === 'number' ? { seasonNumber: rawSeason } : {}),
  };
};
