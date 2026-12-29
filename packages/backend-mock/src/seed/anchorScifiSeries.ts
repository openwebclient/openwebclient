import type { RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import { buildCinemaArtworkDataUri } from '../seedArtwork.ts';
import { OPEN_REFERENCE_STREAM_CATALOG } from '../streamCatalog.ts';

/** Anchor sci-fi series fixture with explicit seasons and playable episode metadata. */
export const SCIFI_008_SERIES_ITEM: RawMediaItemInput = Object.freeze({
  id: 'scifi-008',
  title: 'Angel One — Deep Space Federation Dispatch',
  kind: 'SERIES',
  libraryId: 'lib-shows',
  rating: 'PG',
  year: 2026,
  genres: ['Sci-Fi', 'Science', 'Series'],
  durationSec: 1200,
  streamUrl: OPEN_REFERENCE_STREAM_CATALOG.angelOne.url,
  streamFormat: OPEN_REFERENCE_STREAM_CATALOG.angelOne.format,
  hasEmbeddedSubtitles: true,
  posterUrl: buildCinemaArtworkDataUri('space'),
  backdropUrl: buildCinemaArtworkDataUri('space'),
  synopsis: 'Multi-audio, multi-subtitle MPEG-DASH space drama reference stream for testing live language switching and ABR telemetry.',
  seasons: [{ id: 's1', title: 'Season 1', seasonNumber: 1 }],
  episodes: [
    {
      id: 'scifi-008-s1e1', seasonId: 's1', episodeNumber: 1, title: 'Pilot', durationSec: 1440, durationLabel: '24m',
      streamUrl: OPEN_REFERENCE_STREAM_CATALOG.angelOne.url, streamFormat: OPEN_REFERENCE_STREAM_CATALOG.angelOne.format,
    },
    {
      id: 'scifi-008-s1e2', seasonId: 's1', episodeNumber: 2, title: 'Rising Signal', durationSec: 1440, durationLabel: '24m',
      streamUrl: OPEN_REFERENCE_STREAM_CATALOG.angelOne.url, streamFormat: OPEN_REFERENCE_STREAM_CATALOG.angelOne.format,
    },
    {
      id: 'scifi-008-s1e3', seasonId: 's1', episodeNumber: 3, title: 'Final Act', durationSec: 1560, durationLabel: '26m',
      streamUrl: OPEN_REFERENCE_STREAM_CATALOG.angelOne.url, streamFormat: OPEN_REFERENCE_STREAM_CATALOG.angelOne.format,
    },
  ],
  communityRating: 4.7,
});
