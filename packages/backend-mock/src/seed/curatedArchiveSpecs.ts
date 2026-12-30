import type { CinemaArtworkScene } from '../seedArtwork.ts';
import { OPEN_REFERENCE_STREAM_CATALOG } from '../streamCatalog.ts';

export type StreamKey = keyof typeof OPEN_REFERENCE_STREAM_CATALOG;

/** Curated public-domain and Creative Commons catalog item metadata. */
export interface CuratedArchiveSpec {
  readonly id: string;
  readonly title: string;
  readonly kind: string;
  readonly libraryId: string;
  readonly year: number;
  readonly durationSec: number;
  readonly rating: string;
  readonly genres: readonly string[];
  readonly streamKey: StreamKey;
  readonly artSlug: string;
  readonly scene: CinemaArtworkScene;
  readonly synopsis: string;
  readonly resumeSec?: number;
  readonly communityRating: number;
}

/** Curated 18-title public-domain & Creative Commons archive specs. */
export const CURATED_ARCHIVE_SPECS: ReadonlyArray<CuratedArchiveSpec> = [
  {
    id: 'anime-01', title: "Gulliver's Travels (1939) — Fleischer Animated Feature", kind: 'ANIME', libraryId: 'lib-movies',
    year: 1939, durationSec: 4620, rating: 'G', genres: ['Anime', 'Fantasy', 'Classic'], streamKey: 'gulliversTravels1939',
    artSlug: 'fleischer', scene: 'fleischer', resumeSec: 420, communityRating: 4.7,
    synopsis: '1939 Fleischer Studios animated feature.',
  },
  {
    id: 'anime-02', title: 'Fleischer Superman: The Arctic Giant (1942)', kind: 'ANIME', libraryId: 'lib-shows',
    year: 1942, durationSec: 520, rating: 'PG', genres: ['Anime', 'Action', 'Fantasy'], streamKey: 'supermanArcticGiant',
    artSlug: 'fleischer', scene: 'fleischer', communityRating: 4.8,
    synopsis: '1942 Fleischer animated action short.',
  },
  {
    id: 'anime-03', title: 'Fleischer Superman: Eleventh Hour (1942)', kind: 'ANIME', libraryId: 'lib-shows',
    year: 1942, durationSec: 479, rating: 'PG', genres: ['Anime', 'Action', 'Classic'], streamKey: 'supermanEleventhHour',
    artSlug: 'clockwork', scene: 'clockwork', communityRating: 4.6,
    synopsis: '1942 Fleischer animated short.',
  },
  {
    id: 'combat-01', title: 'Muhammad Ali vs. Floyd Patterson (1972 Archival Bout)', kind: 'BOXING', libraryId: 'lib-movies',
    year: 1972, durationSec: 1796, rating: 'PG', genres: ['Boxing', 'Combat', 'Sports', 'Arena'], streamKey: 'aliVsPatterson',
    artSlug: 'boxing', scene: 'boxing', resumeSec: 310, communityRating: 4.9,
    synopsis: '1972 heavyweight championship bout.',
  },
  {
    id: 'combat-02', title: 'They Made Me a Criminal (1939) — Boxing Noir Drama', kind: 'BOXING', libraryId: 'lib-movies',
    year: 1939, durationSec: 5473, rating: 'PG', genres: ['Boxing', 'Combat', 'Noir', 'Sports'], streamKey: 'theyMadeMeACriminal',
    artSlug: 'boxing', scene: 'boxing', communityRating: 4.7,
    synopsis: '1939 Busby Berkeley boxing noir.',
  },
  {
    id: 'combat-03', title: 'Kid Monk Baroni (1952) — Ringside Boxing Feature', kind: 'BOXING', libraryId: 'lib-movies',
    year: 1952, durationSec: 4773, rating: 'PG', genres: ['Boxing', 'Combat', 'Sports', 'Arena'], streamKey: 'kidMonkBaroni',
    artSlug: 'arena', scene: 'live', communityRating: 4.5,
    synopsis: '1952 prizefighting drama.',
  },
  {
    id: 'noir-01', title: 'The Stranger (1946) — Orson Welles Film Noir', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1946, durationSec: 5473, rating: 'PG', genres: ['Noir', 'Thriller', 'Classic'], streamKey: 'theStranger1946',
    artSlug: 'noir', scene: 'fleischer', resumeSec: 640, communityRating: 4.9,
    synopsis: '1946 Orson Welles film noir.',
  },
  {
    id: 'noir-02', title: 'Scarlet Street (1945) — Fritz Lang Film Noir', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1945, durationSec: 6086, rating: 'PG-13', genres: ['Noir', 'Thriller', 'Classic'], streamKey: 'scarletStreet1945',
    artSlug: 'noir', scene: 'fleischer', communityRating: 4.8,
    synopsis: '1945 Fritz Lang expressionist noir.',
  },
  {
    id: 'noir-03', title: 'Detour (1945) — Classic Highway Film Noir', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1945, durationSec: 4058, rating: 'PG', genres: ['Noir', 'Thriller', 'Classic'], streamKey: 'detour1945',
    artSlug: 'noir', scene: 'fleischer', communityRating: 4.8,
    synopsis: '1945 Edgar G. Ulmer cult noir.',
  },
  {
    id: 'noir-04', title: 'He Walked by Night (1948) — Police Procedural Noir', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1948, durationSec: 4723, rating: 'PG', genres: ['Noir', 'Thriller', 'Classic'], streamKey: 'heWalkedByNight1948',
    artSlug: 'noir', scene: 'fleischer', communityRating: 4.7,
    synopsis: '1948 semi-documentary police noir.',
  },
  {
    id: 'noir-05', title: 'His Girl Friday (1940) — Howard Hawks Classic', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1940, durationSec: 5520, rating: 'G', genres: ['Noir', 'Classic', 'Comedy'], streamKey: 'hisGirlFriday1940',
    artSlug: 'noir', scene: 'fleischer', communityRating: 4.9,
    synopsis: '1940 Howard Hawks newsroom comedy.',
  },
  {
    id: 'cosmos-01', title: 'Apollo 11 — 16mm Onboard NASA Mission Film (1969)', kind: 'DOCUMENTARY', libraryId: 'lib-movies',
    year: 1969, durationSec: 5456, rating: 'G', genres: ['Documentary', 'Science', 'Space'], streamKey: 'apollo11Film',
    artSlug: 'cosmos', scene: 'space', resumeSec: 480, communityRating: 4.9,
    synopsis: '1969 NASA 16mm Apollo 11 mission film.',
  },
  {
    id: 'cosmos-02', title: 'NASA Microgravity Lab: Laminar Flow in Space (2003)', kind: 'DOCUMENTARY', libraryId: 'lib-shows',
    year: 2003, durationSec: 187, rating: 'G', genres: ['Documentary', 'Science', 'Space', 'Engineering'], streamKey: 'nasaLaminarFlow',
    artSlug: 'cosmos', scene: 'space', communityRating: 4.6,
    synopsis: '2003 NASA ISS laminar flow experiment.',
  },
  {
    id: 'cosmos-03', title: 'NASA SCI Files: The Scientific Method (2001)', kind: 'DOCUMENTARY', libraryId: 'lib-shows',
    year: 2001, durationSec: 204, rating: 'G', genres: ['Documentary', 'Science', 'Engineering'], streamKey: 'nasaScientificMethod',
    artSlug: 'cosmos', scene: 'optics', communityRating: 4.5,
    synopsis: '2001 NASA engineering and observation short.',
  },
  {
    id: 'nature-01', title: 'African Savanna Elephant Herd — Wildcam Field Study', kind: 'DOCUMENTARY', libraryId: 'lib-movies',
    year: 2020, durationSec: 584, rating: 'G', genres: ['Documentary', 'Nature'], streamKey: 'elephantHerdWildcam',
    artSlug: 'nature', scene: 'forest', resumeSec: 95, communityRating: 4.7,
    synopsis: 'Archival savanna elephant herd footage.',
  },
  {
    id: 'nature-02', title: 'Wildlife HD — Woodland & Alpine Nature Reel', kind: 'DOCUMENTARY', libraryId: 'lib-movies',
    year: 2021, durationSec: 30, rating: 'G', genres: ['Documentary', 'Nature'], streamKey: 'wildlifeHdReel',
    artSlug: 'nature', scene: 'forest', communityRating: 4.5,
    synopsis: 'Open-archive wildlife and alpine reel.',
  },
  {
    id: 'nature-03', title: 'Grazing Geese — Wetland Avian Observation', kind: 'DOCUMENTARY', libraryId: 'lib-shows',
    year: 2021, durationSec: 40, rating: 'G', genres: ['Documentary', 'Nature'], streamKey: 'grazingGeeseReel',
    artSlug: 'nature', scene: 'forest', communityRating: 4.4,
    synopsis: 'Archival wetland waterfowl clip.',
  },
  {
    id: 'concert-01', title: 'Retrovision — Pour Quoi Royale (Synthwave Netlabel)', kind: 'AUDIO', libraryId: 'lib-music',
    year: 2013, durationSec: 201, rating: 'G', genres: ['Music', 'Concert', 'Ambient'], streamKey: 'retrovisionAudio',
    artSlug: 'concert', scene: 'synthwave', resumeSec: 45, communityRating: 4.7,
    synopsis: 'CC synthwave netlabel audio track.',
  },
];
