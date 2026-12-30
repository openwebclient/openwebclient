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

const BROWSER_PLAYABLE_TRAILER_RE = /\.(mp4|m4v|webm|m3u8)(\?.*)?$/i;
const RAW_MKV_RE = /\.mkv(\?.*)?$/i;

const buildTranscodedMp4PreviewUrl = (origin: string, itemId: string, accessToken: string): string =>
  `${origin}/Videos/${encodeURIComponent(itemId)}/stream.mp4?Static=false&VideoCodec=h264&AudioCodec=aac&MaxHeight=720&api_key=${encodeURIComponent(accessToken)}`;

const resolvePreviewUrl = (
  origin: string,
  id: string,
  raw: RawMediaItemInput,
  fallbackPreviewUrl: string | undefined,
  accessToken?: string | null,
): string | undefined => {
  const cleanOrigin = origin.trim().replace(/\/+$/, '');
  const cleanToken = typeof accessToken === 'string' ? accessToken.trim() : '';
  if (!cleanOrigin || !cleanToken || !id) {
    return fallbackPreviewUrl && !RAW_MKV_RE.test(fallbackPreviewUrl) ? fallbackPreviewUrl : undefined;
  }

  const localTrailers = Reflect.get(raw, 'LocalTrailers');
  if (Array.isArray(localTrailers)) {
    for (const entry of localTrailers) {
      if (!entry || typeof entry !== 'object') continue;
      const trailerId = Reflect.get(entry, 'Id');
      if (typeof trailerId === 'string' && trailerId.trim()) {
        return buildTranscodedMp4PreviewUrl(cleanOrigin, trailerId.trim(), cleanToken);
      }
    }
  }

  const remoteTrailers = Reflect.get(raw, 'RemoteTrailers');
  if (Array.isArray(remoteTrailers)) {
    for (const entry of remoteTrailers) {
      if (!entry || typeof entry !== 'object') continue;
      const url = Reflect.get(entry, 'Url');
      if (typeof url === 'string' && BROWSER_PLAYABLE_TRAILER_RE.test(url) && !RAW_MKV_RE.test(url)) {
        return url;
      }
    }
  }

  return buildTranscodedMp4PreviewUrl(cleanOrigin, id, cleanToken);
};

/** Attaches real Jellyfin Primary/Backdrop artwork URLs, previewUrl, episode numbering, and watched progress. */
export const enrichJellyfinItem = (
  origin: string,
  raw: RawMediaItemInput,
  accessToken?: string | null,
): MediaItem => {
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
  const previewUrl = resolvePreviewUrl(origin, id, raw, base.previewUrl, accessToken);

  return {
    ...base,
    ...(posterUrl !== undefined ? { posterUrl } : {}),
    ...(backdropUrl !== undefined ? { backdropUrl } : {}),
    ...(previewUrl !== undefined ? { previewUrl } : {}),
    durationSec,
    durationLabel: durationSec > 0 ? `${Math.max(1, Math.round(durationSec / 60))}m` : base.durationLabel,
    watched: Boolean(userData ? Reflect.get(userData, 'Played') : false),
    progressPct,
    ...(typeof rawEp === 'number' ? { episodeNumber: rawEp } : {}),
    ...(typeof rawSeason === 'number' ? { seasonNumber: rawSeason } : {}),
  };
};
