import type { RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import { buildCinemaArtworkDataUri } from '../seedArtwork.ts';
import { OPEN_REFERENCE_STREAM_CATALOG } from '../streamCatalog.ts';

/** Anchor open-anime, series, and audio catalog fixtures. */
export const ANCHOR_ANIME_AND_MUSIC_ITEMS: ReadonlyArray<RawMediaItemInput> = Object.freeze([
  {
    id: 'feature-001',
    title: 'Sintel — Dragon Blade Fantasy (Open Anime)',
    kind: 'ANIME',
    libraryId: 'lib-movies',
    rating: 'PG-13',
    year: 2026,
    genres: ['Anime', 'Fantasy', 'Action'],
    durationSec: 888,
    resumeSec: 120,
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.sintel.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.sintel.format,
    hasEmbeddedSubtitles: true,
    posterUrl: buildCinemaArtworkDataUri('sintel'),
    backdropUrl: buildCinemaArtworkDataUri('sintel'),
    previewUrl: OPEN_REFERENCE_STREAM_CATALOG.elephantsDream.url,
    synopsis: 'CC-BY Blender Open Movie following warrior Sintel across frozen peaks in search of her baby dragon Scales — full MPEG-DASH ABR with WebVTT captions.',
    skipSegments: [
      { label: 'Intro', startSec: 15, endSec: 65 },
      { label: 'Credits', startSec: 760, endSec: 888 },
    ],
    communityRating: 4.9,
  },
  {
    id: 'series-002',
    title: 'Fleischer Classics: Man of Tomorrow (1941)',
    kind: 'SERIES',
    libraryId: 'lib-shows',
    rating: 'PG',
    year: 1941,
    genres: ['Anime', 'Action', 'Comics'],
    durationSec: 620,
    resumeSec: 90,
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.superman1941.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.superman1941.format,
    posterUrl: buildCinemaArtworkDataUri('fleischer'),
    backdropUrl: buildCinemaArtworkDataUri('fleischer'),
    previewUrl: OPEN_REFERENCE_STREAM_CATALOG.superman1941.url,
    synopsis: 'Public-domain 1941 Fleischer Studios hand-drawn action classic that directly influenced modern shonen animation and kinetic fight choreography.',
    seasons: [{ id: 's-201', title: 'Golden Age Shorts (1941–1942)', seasonNumber: 1 }],
    episodes: [
      {
        id: 'ep-201', seasonId: 's-201', title: 'E1: The Mad Scientist (1941)', durationSec: 620, durationLabel: '10m',
        streamUrl: OPEN_REFERENCE_STREAM_CATALOG.superman1941.url, streamFormat: OPEN_REFERENCE_STREAM_CATALOG.superman1941.format,
      },
      {
        id: 'ep-202', seasonId: 's-201', title: 'E2: The Mechanical Monsters (1941)', durationSec: 615, durationLabel: '10m',
        streamUrl: OPEN_REFERENCE_STREAM_CATALOG.supermanMechanicalMonsters.url, streamFormat: OPEN_REFERENCE_STREAM_CATALOG.supermanMechanicalMonsters.format,
      },
      {
        id: 'ep-203', seasonId: 's-201', title: 'E3: Billion Dollar Limited (1942)', durationSec: 525, durationLabel: '9m',
        streamUrl: OPEN_REFERENCE_STREAM_CATALOG.supermanBillionDollarLimited.url, streamFormat: OPEN_REFERENCE_STREAM_CATALOG.supermanBillionDollarLimited.format,
      },
      {
        id: 'ep-204', seasonId: 's-201', title: 'E4: Electric Earthquake (1942)', durationSec: 523, durationLabel: '9m',
        streamUrl: OPEN_REFERENCE_STREAM_CATALOG.supermanElectricEarthquake.url, streamFormat: OPEN_REFERENCE_STREAM_CATALOG.supermanElectricEarthquake.format,
      },
    ],
    communityRating: 4.9,
  },
  {
    id: 'music-003',
    title: 'ProleteR — April Showers (Electro-Swing Instrumental)',
    kind: 'AUDIO',
    libraryId: 'lib-music',
    artist: 'ProleteR',
    album: 'Curses From Past Times (CC)',
    rating: 'G',
    year: 2012,
    genres: ['Music', 'Ambient', 'Instrumental'],
    durationSec: 269,
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.aprilShowersAudio.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.aprilShowersAudio.format,
    posterUrl: buildCinemaArtworkDataUri('synthwave'),
    backdropUrl: buildCinemaArtworkDataUri('synthwave'),
    synopsis: 'Creative Commons electro-swing & instrumental walkout recording for testing persistent audio playback and mini-player controls.',
  },
]);
