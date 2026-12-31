/** Default fallback metadata for a Jellyfin series when catalog lookup returns no record. */
export const DEFAULT_FALLBACK_SERIES_METADATA = /*#__PURE__*/ Object.freeze({
  title: 'Series',
  kind: 'Series',
  category: 'scifi',
  rating: 'NR',
  durationSec: 0,
  durationLabel: '—',
  streamFormat: 'hls',
  synopsis: 'Streamed live from your connected Jellyfin server.',
} as const);

/** Default fallback stream and season naming values for Jellyfin episode mapping. */
export const DEFAULT_JELLYFIN_EPISODE_FALLBACKS = /*#__PURE__*/ Object.freeze({
  streamUrlExtension: '.m3u8',
  seasonTitlePrefix: 'Season',
  seasonIdPrefix: 'season-',
  defaultSeasonNumber: 1,
} as const);
