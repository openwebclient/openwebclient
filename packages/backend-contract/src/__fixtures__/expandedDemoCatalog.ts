import type { RawMediaItemInput } from '../contract.ts';
import { buildCinemaArtworkDataUri, type CinemaArtworkScene } from '../seedArtwork.ts';
import { OPEN_REFERENCE_STREAM_CATALOG } from '../streamCatalog.ts';

type StreamKey = keyof typeof OPEN_REFERENCE_STREAM_CATALOG;

interface CuratedArchiveSpec {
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

const CURATED_ARCHIVE_SPECS: ReadonlyArray<CuratedArchiveSpec> = [
  {
    id: 'anime-01', title: "Gulliver's Travels (1939) — Fleischer Animated Feature", kind: 'ANIME', libraryId: 'lib-movies',
    year: 1939, durationSec: 4620, rating: 'G', genres: ['Anime', 'Fantasy', 'Classic'], streamKey: 'gulliversTravels1939',
    artSlug: 'fleischer', scene: 'fleischer', resumeSec: 420, communityRating: 4.7,
    synopsis: 'Public-domain 1939 Fleischer Studios Technicolor animated feature adapting Jonathan Swift into classic cel-animated adventure.',
  },
  {
    id: 'anime-02', title: 'Fleischer Superman: The Arctic Giant (1942)', kind: 'ANIME', libraryId: 'lib-shows',
    year: 1942, durationSec: 520, rating: 'PG', genres: ['Anime', 'Action', 'Fantasy'], streamKey: 'supermanArcticGiant',
    artSlug: 'fleischer', scene: 'fleischer', communityRating: 4.8,
    synopsis: 'Public-domain 1942 Fleischer animated action short pitting Metropolis against an awakened prehistoric monster.',
  },
  {
    id: 'anime-03', title: 'Fleischer Superman: Eleventh Hour (1942)', kind: 'ANIME', libraryId: 'lib-shows',
    year: 1942, durationSec: 479, rating: 'PG', genres: ['Anime', 'Action', 'Classic'], streamKey: 'supermanEleventhHour',
    artSlug: 'clockwork', scene: 'clockwork', communityRating: 4.6,
    synopsis: 'Public-domain 1942 Famous/Fleischer animated short showcasing classic hand-drawn action pacing.',
  },
  {
    id: 'combat-01', title: 'Muhammad Ali vs. Floyd Patterson (1972 Archival Bout)', kind: 'BOXING', libraryId: 'lib-movies',
    year: 1972, durationSec: 1796, rating: 'PG', genres: ['Boxing', 'Combat', 'Sports', 'Arena'], streamKey: 'aliVsPatterson',
    artSlug: 'boxing', scene: 'boxing', resumeSec: 310, communityRating: 4.9,
    synopsis: 'Archival championship heavyweight bout footage featuring Muhammad Ali and Floyd Patterson inside the ring.',
  },
  {
    id: 'combat-02', title: 'They Made Me a Criminal (1939) — Boxing Noir Drama', kind: 'BOXING', libraryId: 'lib-movies',
    year: 1939, durationSec: 5473, rating: 'PG', genres: ['Boxing', 'Combat', 'Noir', 'Sports'], streamKey: 'theyMadeMeACriminal',
    artSlug: 'boxing', scene: 'boxing', communityRating: 4.7,
    synopsis: 'Public-domain 1939 Busby Berkeley boxing noir starring John Garfield as a champion fighter on the run.',
  },
  {
    id: 'combat-03', title: 'Kid Monk Baroni (1952) — Ringside Boxing Feature', kind: 'BOXING', libraryId: 'lib-movies',
    year: 1952, durationSec: 4773, rating: 'PG', genres: ['Boxing', 'Combat', 'Sports', 'Arena'], streamKey: 'kidMonkBaroni',
    artSlug: 'arena', scene: 'live', communityRating: 4.5,
    synopsis: 'Public-domain 1952 prizefighting drama starring Leonard Nimoy as a street fighter rising through the boxing ranks.',
  },
  {
    id: 'noir-01', title: 'The Stranger (1946) — Orson Welles Film Noir', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1946, durationSec: 5473, rating: 'PG', genres: ['Noir', 'Thriller', 'Classic'], streamKey: 'theStranger1946',
    artSlug: 'noir', scene: 'fleischer', resumeSec: 640, communityRating: 4.9,
    synopsis: 'Public-domain 1946 thriller directed by and starring Orson Welles alongside Edward G. Robinson in a small New England town.',
  },
  {
    id: 'noir-02', title: 'Scarlet Street (1945) — Fritz Lang Film Noir', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1945, durationSec: 6086, rating: 'PG-13', genres: ['Noir', 'Thriller', 'Classic'], streamKey: 'scarletStreet1945',
    artSlug: 'noir', scene: 'fleischer', communityRating: 4.8,
    synopsis: 'Public-domain 1945 Fritz Lang expressionist noir starring Edward G. Robinson and Joan Bennett in Greenwich Village.',
  },
  {
    id: 'noir-03', title: 'Detour (1945) — Classic Highway Film Noir', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1945, durationSec: 4058, rating: 'PG', genres: ['Noir', 'Thriller', 'Classic'], streamKey: 'detour1945',
    artSlug: 'noir', scene: 'fleischer', communityRating: 4.8,
    synopsis: 'Public-domain 1945 Edgar G. Ulmer cult noir tracing a nightclub pianist hitchhiking west into an escalating trap.',
  },
  {
    id: 'noir-04', title: 'He Walked by Night (1948) — Police Procedural Noir', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1948, durationSec: 4723, rating: 'PG', genres: ['Noir', 'Thriller', 'Classic'], streamKey: 'heWalkedByNight1948',
    artSlug: 'noir', scene: 'fleischer', communityRating: 4.7,
    synopsis: 'Public-domain 1948 semi-documentary Los Angeles noir shot by John Alton that directly inspired modern police procedurals.',
  },
  {
    id: 'noir-05', title: 'His Girl Friday (1940) — Howard Hawks Classic', kind: 'MOVIE', libraryId: 'lib-movies',
    year: 1940, durationSec: 5520, rating: 'G', genres: ['Noir', 'Classic', 'Comedy'], streamKey: 'hisGirlFriday1940',
    artSlug: 'noir', scene: 'fleischer', communityRating: 4.9,
    synopsis: 'Public-domain 1940 newsroom screwball classic starring Cary Grant and Rosalind Russell with rapid-fire dialogue.',
  },
  {
    id: 'cosmos-01', title: 'Apollo 11 — 16mm Onboard NASA Mission Film (1969)', kind: 'DOCUMENTARY', libraryId: 'lib-movies',
    year: 1969, durationSec: 5456, rating: 'G', genres: ['Documentary', 'Science', 'Space'], streamKey: 'apollo11Film',
    artSlug: 'cosmos', scene: 'space', resumeSec: 480, communityRating: 4.9,
    synopsis: 'Public-domain NASA 16mm onboard spacecraft film documenting the historic 1969 Apollo 11 lunar landing mission.',
  },
  {
    id: 'cosmos-02', title: 'NASA Microgravity Lab: Laminar Flow in Space (2003)', kind: 'DOCUMENTARY', libraryId: 'lib-shows',
    year: 2003, durationSec: 187, rating: 'G', genres: ['Documentary', 'Science', 'Space', 'Engineering'], streamKey: 'nasaLaminarFlow',
    artSlug: 'cosmos', scene: 'space', communityRating: 4.6,
    synopsis: 'Public-domain NASA Marshall Space Flight Center demonstration of fluid laminar flow aboard the International Space Station.',
  },
  {
    id: 'cosmos-03', title: 'NASA SCI Files: The Scientific Method (2001)', kind: 'DOCUMENTARY', libraryId: 'lib-shows',
    year: 2001, durationSec: 204, rating: 'G', genres: ['Documentary', 'Science', 'Engineering'], streamKey: 'nasaScientificMethod',
    artSlug: 'cosmos', scene: 'optics', communityRating: 4.5,
    synopsis: 'Public-domain NASA educational engineering segment exploring experimental observation and hypothesis testing.',
  },
  {
    id: 'nature-01', title: 'African Savanna Elephant Herd — Wildcam Field Study', kind: 'DOCUMENTARY', libraryId: 'lib-movies',
    year: 2020, durationSec: 584, rating: 'G', genres: ['Documentary', 'Nature'], streamKey: 'elephantHerdWildcam',
    artSlug: 'nature', scene: 'forest', resumeSec: 95, communityRating: 4.7,
    synopsis: 'Open archival savanna wildcam footage capturing an elephant herd crossing and foraging in natural habitat.',
  },
  {
    id: 'nature-02', title: 'Wildlife HD — Woodland & Alpine Nature Reel', kind: 'DOCUMENTARY', libraryId: 'lib-movies',
    year: 2021, durationSec: 30, rating: 'G', genres: ['Documentary', 'Nature'], streamKey: 'wildlifeHdReel',
    artSlug: 'nature', scene: 'forest', communityRating: 4.5,
    synopsis: 'Open-archive wildlife field reel showcasing birds, mammals, and alpine waterways in high-motion video.',
  },
  {
    id: 'nature-03', title: 'Grazing Geese — Wetland Avian Observation', kind: 'DOCUMENTARY', libraryId: 'lib-shows',
    year: 2021, durationSec: 40, rating: 'G', genres: ['Documentary', 'Nature'], streamKey: 'grazingGeeseReel',
    artSlug: 'nature', scene: 'forest', communityRating: 4.4,
    synopsis: 'Open archival wetland observation clip capturing waterfowl movement for crisp natural-motion playback testing.',
  },
  {
    id: 'concert-01', title: 'Retrovision — Pour Quoi Royale (Synthwave Netlabel)', kind: 'AUDIO', libraryId: 'lib-music',
    year: 2013, durationSec: 201, rating: 'G', genres: ['Music', 'Concert', 'Ambient'], streamKey: 'retrovisionAudio',
    artSlug: 'concert', scene: 'synthwave', resumeSec: 45, communityRating: 4.7,
    synopsis: 'Creative Commons electronic netlabel track from the Retrovision compilation for multi-track audio queue playback.',
  },
];

/** Authentic 18-title public-domain & Creative Commons expansion with 1:1 unique verified stream URLs. */
export const EXPANDED_DEMO_CATALOG: ReadonlyArray<RawMediaItemInput> = Object.freeze(
  CURATED_ARCHIVE_SPECS.map((spec) => {
    const stream = OPEN_REFERENCE_STREAM_CATALOG[spec.streamKey];
    const fallbackArt = buildCinemaArtworkDataUri(spec.scene);

    return {
      id: spec.id,
      title: spec.title,
      kind: spec.kind,
      libraryId: spec.libraryId,
      rating: spec.rating,
      year: spec.year,
      genres: [...spec.genres],
      durationSec: spec.durationSec,
      resumeSec: spec.resumeSec ?? 0,
      streamUrl: stream.url,
      streamFormat: stream.format,
      posterUrl: fallbackArt,
      backdropUrl: fallbackArt,
      artSlug: spec.artSlug,
      synopsis: spec.synopsis,
      communityRating: spec.communityRating,
    };
  }),
);

/** Generates a deterministic N-item synthetic load-test catalog with honest clone labels for RecyclerRail stress tests. */
export function buildLoadTestCatalog(
  baseItems: ReadonlyArray<RawMediaItemInput>,
  targetCount: number,
): RawMediaItemInput[] {
  const safeTarget = Math.max(baseItems.length, Math.min(2000, Math.floor(targetCount)));
  if (safeTarget <= baseItems.length || baseItems.length === 0) return [...baseItems];

  const out: RawMediaItemInput[] = [...baseItems];
  let idx = 0;

  while (out.length < safeTarget) {
    const src = baseItems[idx % baseItems.length]!;
    const cycle = Math.floor(idx / baseItems.length) + 2;
    out.push({
      ...src,
      id: `${src.id}-vol${cycle}-${out.length}`,
      title: `${src.title} [Load-Test Clone #${cycle}]`,
      resumeSec: 0,
    });
    idx += 1;
  }

  return out;
}
