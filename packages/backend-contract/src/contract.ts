import type {
  BackendCapabilities,
  MediaItem,
  RawMediaItemInput,
} from '@openwebclient/data-types';

export type { RawMediaItemInput } from '@openwebclient/data-types/media';

export const REQUIRED_BACKEND_DOMAINS = Object.freeze([
  'auth',
  'profiles',
  'catalog',
  'userData',
  'playback',
  'liveTv',
  'syncPlay',
  'sessions',
  'downloads',
  'admin',
] as const);

/** Conservative baseline backend capability flags (all optional domains disabled except email/password auth). */
export const DEFAULT_BACKEND_CAPABILITIES: Readonly<BackendCapabilities> = Object.freeze({
  emailPasswordAuth: true,
  devicePinAuth: false,
  qrPairing: false,
  quickConnect: false,
  multiProfile: false,
  multiLibrary: false,
  directPlayTranscode: false,
  liveTvEpg: false,
  dvrTimers: false,
  syncPlay: false,
  remoteCast: false,
  offlineDownloads: false,
  audioQueue: false,
  collections: false,
  playlists: false,
  concurrentStreamLease: false,
  adBreaks: false,
  markPlayed: false,
  reviewsAndRatings: false,
  serverAdmin: false,
});

export const createCapabilityMap = (
  overrides: Partial<BackendCapabilities> = {},
): Readonly<BackendCapabilities> => {
  return Object.freeze({ ...DEFAULT_BACKEND_CAPABILITIES, ...overrides });
};

export const assertMediaBackendContract = <T extends object>(adapter: T): T => {
  if (!adapter || typeof adapter !== 'object') {
    throw new Error('Injected media backend adapter must be an object.');
  }

  const id = Reflect.get(adapter, 'id');
  if (!id || typeof id !== 'string') {
    throw new Error('Injected media backend adapter must define a string "id".');
  }
  const capabilities = Reflect.get(adapter, 'capabilities');
  if (!capabilities || typeof capabilities !== 'object') {
    throw new Error(`Backend "${id}" must expose a "capabilities" map.`);
  }

  for (const domain of REQUIRED_BACKEND_DOMAINS) {
    const slice = Reflect.get(adapter, domain);
    if (!slice || typeof slice !== 'object') {
      throw new Error(`Backend "${id}" is missing required domain "${domain}".`);
    }
  }

  return adapter;
};

export const normalizeMediaItem = (raw: RawMediaItemInput = {}): MediaItem => {
  const runtimeTicks = typeof raw.RunTimeTicks === 'number' ? raw.RunTimeTicks : null;
  const durationSec =
    typeof raw.durationSec === 'number'
      ? raw.durationSec
      : runtimeTicks !== null
        ? Math.round(runtimeTicks / 10_000_000)
        : 0;
  const resumeSec =
    typeof raw.resumeSec === 'number'
      ? raw.resumeSec
      : typeof raw.UserData?.PlaybackPositionTicks === 'number'
        ? Math.round(raw.UserData.PlaybackPositionTicks / 10_000_000)
        : 0;

  const progressPct =
    typeof raw.progressPct === 'number'
      ? Math.min(100, Math.max(0, Math.round(raw.progressPct)))
      : durationSec > 0 && resumeSec > 0
        ? Math.min(100, Math.max(0, Math.round((resumeSec / durationSec) * 100)))
        : 0;

  return {
    id: String(raw.id ?? raw.Id ?? ''),
    title: String(raw.title ?? raw.Name ?? 'Untitled'),
    kind: String(raw.kind ?? raw.Type ?? 'MEDIA').toUpperCase(),
    libraryId: raw.libraryId ?? raw.ParentId ?? null,
    synopsis: String(raw.synopsis ?? raw.Overview ?? ''),
    rating: String(raw.rating ?? raw.OfficialRating ?? 'NR'),
    year: raw.year ?? raw.ProductionYear ?? null,
    genres: Array.isArray(raw.genres) ? [...raw.genres] : Array.isArray(raw.Genres) ? [...raw.Genres] : [],
    durationSec,
    durationLabel:
      raw.durationLabel ||
      (raw.isLive ? 'LIVE' : durationSec > 0 ? `${Math.max(1, Math.round(durationSec / 60))}m` : '—'),
    resumeSec,
    progressPct,
    isLive: Boolean(raw.isLive || raw.Type === 'TvChannel'),
    played: Boolean(raw.played ?? raw.UserData?.Played ?? false),
    isFavorite: Boolean(raw.isFavorite ?? raw.UserData?.IsFavorite ?? false),
    communityRating: raw.communityRating ?? raw.CommunityRating ?? null,
    skipSegments: Array.isArray(raw.skipSegments) ? [...raw.skipSegments] : [],
    seasons: Array.isArray(raw.seasons) ? [...raw.seasons] : [],
    episodes: Array.isArray(raw.episodes) ? [...raw.episodes] : [],
    tracks: Array.isArray(raw.tracks) ? [...raw.tracks] : [],
    artist: raw.artist ?? raw.AlbumArtist ?? null,
    album: raw.album ?? raw.Album ?? null,
    ...(raw.number !== undefined ? { number: raw.number } : {}),
    ...(raw.streamUrl ? { streamUrl: raw.streamUrl } : {}),
    ...(raw.streamFormat ? { streamFormat: raw.streamFormat } : {}),
    ...(typeof raw.hasEmbeddedSubtitles === 'boolean' ? { hasEmbeddedSubtitles: raw.hasEmbeddedSubtitles } : {}),
    ...(raw.posterUrl ? { posterUrl: raw.posterUrl } : {}),
    ...(raw.backdropUrl ? { backdropUrl: raw.backdropUrl } : {}),
    ...(raw.previewUrl ? { previewUrl: raw.previewUrl } : {}),
    ...(raw.artSlug ? { artSlug: raw.artSlug } : {}),
    ...((raw.seriesId ?? raw.SeriesId) ? { seriesId: raw.seriesId ?? raw.SeriesId } : {}),
    ...((raw.seasonId ?? raw.SeasonId) ? { seasonId: raw.seasonId ?? raw.SeasonId } : {}),
    ...((raw.seriesName ?? raw.SeriesName) ? { seriesName: raw.seriesName ?? raw.SeriesName } : {}),
    ...((raw.seasonName ?? raw.SeasonName) ? { seasonName: raw.seasonName ?? raw.SeasonName } : {}),
  };
};
