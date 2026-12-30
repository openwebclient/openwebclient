import type { RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import { buildCinemaArtworkDataUri } from '../seedArtwork.ts';
import { OPEN_REFERENCE_STREAM_CATALOG } from '../streamCatalog.ts';
import { CURATED_ARCHIVE_SPECS } from './curatedArchiveSpecs.ts';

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

/** Appends N deterministic synthetic load-test clones on top of `baseItems` for RecyclerRail stress tests. */
export const appendLoadTestClones = (
  baseItems: ReadonlyArray<RawMediaItemInput>,
  cloneCount: number,
): RawMediaItemInput[] => {
  const safeClones = Math.max(0, Math.min(5000, Math.floor(cloneCount)));
  if (safeClones <= 0 || baseItems.length === 0) return [...baseItems];

  const out: RawMediaItemInput[] = [...baseItems];
  for (let idx = 0; idx < safeClones; idx += 1) {
    const src = baseItems[idx % baseItems.length];
    if (!src) break;
    const cycle = Math.floor(idx / baseItems.length) + 2;
    out.push({
      ...src,
      id: `${src.id}-vol${cycle}-${out.length}`,
      title: `${src.title} [Load-Test Clone #${cycle}]`,
      resumeSec: 0,
    });
  }

  return out;
};

/** Generates a deterministic N-item synthetic load-test catalog with honest clone labels for RecyclerRail stress tests. */
export const buildLoadTestCatalog = (
  baseItems: ReadonlyArray<RawMediaItemInput>,
  targetCount: number,
): RawMediaItemInput[] => {
  const safeTarget = Math.max(baseItems.length, Math.min(2000, Math.floor(targetCount)));
  return appendLoadTestClones(baseItems, safeTarget - baseItems.length);
};
