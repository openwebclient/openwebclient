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

const spec = (
  id: string,
  title: string,
  kind: string,
  libraryId: string,
  year: number,
  durationSec: number,
  rating: string,
  genres: readonly string[],
  streamKey: StreamKey,
  artSlug: string,
  scene: CinemaArtworkScene,
  communityRating: number,
  synopsis: string,
  resumeSec?: number,
): CuratedArchiveSpec => ({
  id, title, kind, libraryId, year, durationSec, rating, genres, streamKey, artSlug, scene, communityRating, synopsis,
  ...(resumeSec !== undefined ? { resumeSec } : {}),
});

/** Curated 18-title public-domain & Creative Commons archive specs. */
export const CURATED_ARCHIVE_SPECS: ReadonlyArray<CuratedArchiveSpec> = [
  spec('anime-01', "Gulliver's Travels (1939) — Fleischer Animated Feature", 'ANIME', 'lib-movies', 1939, 4620, 'G', ['Anime', 'Fantasy', 'Classic'], 'gulliversTravels1939', 'fleischer', 'fleischer', 4.7, '1939 Fleischer Studios animated feature.', 420),
  spec('anime-02', 'Fleischer Superman: The Arctic Giant (1942)', 'ANIME', 'lib-shows', 1942, 520, 'PG', ['Anime', 'Action', 'Fantasy'], 'supermanArcticGiant', 'fleischer', 'fleischer', 4.8, '1942 Fleischer animated action short.'),
  spec('anime-03', 'Fleischer Superman: Eleventh Hour (1942)', 'ANIME', 'lib-shows', 1942, 479, 'PG', ['Anime', 'Action', 'Classic'], 'supermanEleventhHour', 'clockwork', 'clockwork', 4.6, '1942 Fleischer animated short.'),
  spec('combat-01', 'Muhammad Ali vs. Floyd Patterson (1972 Archival Bout)', 'BOXING', 'lib-movies', 1972, 1796, 'PG', ['Boxing', 'Combat', 'Sports', 'Arena'], 'aliVsPatterson', 'boxing', 'boxing', 4.9, '1972 heavyweight championship bout.', 310),
  spec('combat-02', 'They Made Me a Criminal (1939) — Boxing Noir Drama', 'BOXING', 'lib-movies', 1939, 5473, 'PG', ['Boxing', 'Combat', 'Noir', 'Sports'], 'theyMadeMeACriminal', 'boxing', 'boxing', 4.7, '1939 Busby Berkeley boxing noir.'),
  spec('combat-03', 'Kid Monk Baroni (1952) — Ringside Boxing Feature', 'BOXING', 'lib-movies', 1952, 4773, 'PG', ['Boxing', 'Combat', 'Sports', 'Arena'], 'kidMonkBaroni', 'arena', 'live', 4.5, '1952 prizefighting drama.'),
  spec('noir-01', 'The Stranger (1946) — Orson Welles Film Noir', 'MOVIE', 'lib-movies', 1946, 5473, 'PG', ['Noir', 'Thriller', 'Classic'], 'theStranger1946', 'noir', 'fleischer', 4.9, '1946 Orson Welles film noir.', 640),
  spec('noir-02', 'Scarlet Street (1945) — Fritz Lang Film Noir', 'MOVIE', 'lib-movies', 1945, 6086, 'PG-13', ['Noir', 'Thriller', 'Classic'], 'scarletStreet1945', 'noir', 'fleischer', 4.8, '1945 Fritz Lang expressionist noir.'),
  spec('noir-03', 'Detour (1945) — Classic Highway Film Noir', 'MOVIE', 'lib-movies', 1945, 4058, 'PG', ['Noir', 'Thriller', 'Classic'], 'detour1945', 'noir', 'fleischer', 4.8, '1945 Edgar G. Ulmer cult noir.'),
  spec('noir-04', 'He Walked by Night (1948) — Police Procedural Noir', 'MOVIE', 'lib-movies', 1948, 4723, 'PG', ['Noir', 'Thriller', 'Classic'], 'heWalkedByNight1948', 'noir', 'fleischer', 4.7, '1948 semi-documentary police noir.'),
  spec('noir-05', 'His Girl Friday (1940) — Howard Hawks Classic', 'MOVIE', 'lib-movies', 1940, 5520, 'G', ['Noir', 'Classic', 'Comedy'], 'hisGirlFriday1940', 'noir', 'fleischer', 4.9, '1940 Howard Hawks newsroom comedy.'),
  spec('cosmos-01', 'Apollo 11 — 16mm Onboard NASA Mission Film (1969)', 'DOCUMENTARY', 'lib-movies', 1969, 5456, 'G', ['Documentary', 'Science', 'Space'], 'apollo11Film', 'cosmos', 'space', 4.9, '1969 NASA 16mm Apollo 11 mission film.', 480),
  spec('cosmos-02', 'NASA Microgravity Lab: Laminar Flow in Space (2003)', 'DOCUMENTARY', 'lib-shows', 2003, 187, 'G', ['Documentary', 'Science', 'Space', 'Engineering'], 'nasaLaminarFlow', 'cosmos', 'space', 4.6, '2003 NASA ISS laminar flow experiment.'),
  spec('cosmos-03', 'NASA SCI Files: The Scientific Method (2001)', 'DOCUMENTARY', 'lib-shows', 2001, 204, 'G', ['Documentary', 'Science', 'Engineering'], 'nasaScientificMethod', 'cosmos', 'optics', 4.5, '2001 NASA engineering and observation short.'),
  spec('nature-01', 'African Savanna Elephant Herd — Wildcam Field Study', 'DOCUMENTARY', 'lib-movies', 2020, 584, 'G', ['Documentary', 'Nature'], 'elephantHerdWildcam', 'nature', 'forest', 4.7, 'Archival savanna elephant herd footage.', 95),
  spec('nature-02', 'Wildlife HD — Woodland & Alpine Nature Reel', 'DOCUMENTARY', 'lib-movies', 2021, 30, 'G', ['Documentary', 'Nature'], 'wildlifeHdReel', 'nature', 'forest', 4.5, 'Open-archive wildlife and alpine reel.'),
  spec('nature-03', 'Grazing Geese — Wetland Avian Observation', 'DOCUMENTARY', 'lib-shows', 2021, 40, 'G', ['Documentary', 'Nature'], 'grazingGeeseReel', 'nature', 'forest', 4.4, 'Archival wetland waterfowl clip.'),
  spec('concert-01', 'Retrovision — Pour Quoi Royale (Synthwave Netlabel)', 'AUDIO', 'lib-music', 2013, 201, 'G', ['Music', 'Concert', 'Ambient'], 'retrovisionAudio', 'concert', 'synthwave', 4.7, 'CC synthwave netlabel audio track.', 45),
];
