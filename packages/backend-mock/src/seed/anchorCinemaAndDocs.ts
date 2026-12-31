import type { RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import { buildCinemaArtworkDataUri, type CinemaArtworkScene } from '../seedArtwork.ts';
import { OPEN_REFERENCE_STREAM_CATALOG } from '../streamCatalog.ts';
import { SCIFI_008_SERIES_ITEM } from './anchorScifiSeries.ts';

const item = (
  id: string,
  title: string,
  kind: string,
  libraryId: string,
  rating: string,
  year: number,
  genres: readonly string[],
  durationSec: number,
  stream: { readonly url: string; readonly format: string; readonly hasEmbeddedSubtitles?: boolean },
  scene: CinemaArtworkScene,
  synopsis: string,
  communityRating: number,
  extra: { readonly resumeSec?: number; readonly previewUrl?: string } = {},
): RawMediaItemInput => {
  const art = buildCinemaArtworkDataUri(scene);
  return {
    id, title, kind, libraryId, rating, year, genres: [...genres], durationSec,
    streamUrl: stream.url, streamFormat: stream.format,
    ...(stream.hasEmbeddedSubtitles ? { hasEmbeddedSubtitles: true } : {}),
    ...(extra.resumeSec !== undefined ? { resumeSec: extra.resumeSec } : {}),
    ...(extra.previewUrl !== undefined ? { previewUrl: extra.previewUrl } : {}),
    posterUrl: art, backdropUrl: art, synopsis, communityRating,
  };
};

/** Anchor combat, sci-fi, animation, and documentary catalog fixtures. */
export const ANCHOR_CINEMA_AND_DOCS_ITEMS: ReadonlyArray<RawMediaItemInput> = Object.freeze([
  item('doc-004', 'The Joe Louis Story — Championship Boxing Archive', 'BOXING', 'lib-movies', 'PG', 1953, ['Boxing', 'Combat', 'Documentary'], 5280, OPEN_REFERENCE_STREAM_CATALOG.joeLouis, 'boxing', '1953 heavyweight boxing archive of Joe Louis.', 4.8, { resumeSec: 340, previewUrl: OPEN_REFERENCE_STREAM_CATALOG.joeLouis.url }),
  item('doc-005', 'Ringside Boxing Sparring Sessions (Archival)', 'BOXING', 'lib-movies', 'PG', 2024, ['Boxing', 'Combat', 'Training'], 1840, OPEN_REFERENCE_STREAM_CATALOG.boxingSparring, 'sparring', 'Archival ringside boxing sparring rounds.', 4.6, { previewUrl: OPEN_REFERENCE_STREAM_CATALOG.boxingSparring.url }),
  item('combat-006', 'Mat Control: Championship Grappling & Takedowns', 'COMBAT', 'lib-shows', 'PG', 2022, ['MMA', 'Combat', 'Grappling'], 3600, OPEN_REFERENCE_STREAM_CATALOG.combatWrestling, 'grappling', 'CC dual-meet grappling and takedowns showcase.', 4.7, { previewUrl: OPEN_REFERENCE_STREAM_CATALOG.combatWrestling.url }),
  item('scifi-007', 'Tears of Steel — Cyberpunk Mecha Rebellion', 'MOVIE', 'lib-movies', 'PG-13', 2025, ['Sci-Fi', 'Action', 'Cyberpunk'], 734, OPEN_REFERENCE_STREAM_CATALOG.tearsOfSteel, 'cyberpunk', 'CC-BY Blender sci-fi action short.', 4.8),
  SCIFI_008_SERIES_ITEM,
  item('anime-009', 'Elephants Dream — Surreal Mechanical Realm', 'ANIME', 'lib-movies', 'PG', 2025, ['Anime', 'Sci-Fi', 'Surreal'], 653, OPEN_REFERENCE_STREAM_CATALOG.elephantsDream, 'clockwork', 'CC-BY surreal biomechanical animated short.', 4.6, { previewUrl: OPEN_REFERENCE_STREAM_CATALOG.elephantsDream.url }),
  item('anime-010', 'Big Buck Bunny: Forest Showdown (HLS 60fps)', 'ANIME', 'lib-movies', 'G', 2025, ['Anime', 'Comedy', 'Action'], 596, OPEN_REFERENCE_STREAM_CATALOG.bigBuckBunnyHls, 'forest', 'CC-BY 60fps HLS animated comedy.', 4.8),
  item('doc-011', 'Heliocentrism — Celestial Mechanics Documentary', 'DOCUMENTARY', 'lib-movies', 'G', 2026, ['Documentary', 'Science', 'Engineering'], 2100, OPEN_REFERENCE_STREAM_CATALOG.heliocentrism, 'optics', 'Open MPEG-DASH orbital mechanics documentary.', 4.7),
]);
