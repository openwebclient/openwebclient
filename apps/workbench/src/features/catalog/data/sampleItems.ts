import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import {
  inferCatalogCategory,
  normalizeStreamFormat,
} from '@openwebclient/app-kit/catalog';
import {
  buildLoadTestCatalog,
  DEFAULT_SEED_ITEMS,
  OPEN_REFERENCE_STREAM_CATALOG,
} from '@openwebclient/backend-mock';
import type { RawMediaItemInput } from '@openwebclient/data-types/media';
import type { WorkbenchSampleItem } from '../../../shared/index.ts';

export type { WorkbenchSampleItem } from '../../../shared/index.ts';

export const WORKBENCH_DEMO_STREAM = OPEN_REFERENCE_STREAM_CATALOG.sintel.url;

const ANCHOR_ART_FILES: Readonly<Record<string, string>> = Object.freeze({
  'feature-001': 'artwork/sintel.jpg',
  'series-002': 'artwork/fleischer.jpg',
  'music-003': 'artwork/concert.jpg',
  'doc-004': 'artwork/boxing.jpg',
  'doc-005': 'artwork/boxing.jpg',
  'combat-006': 'artwork/arena.jpg',
  'scifi-007': 'artwork/cyberpunk.jpg',
  'scifi-008': 'artwork/cosmos.jpg',
  'anime-009': 'artwork/clockwork.jpg',
  'anime-010': 'artwork/forest.jpg',
  'doc-011': 'artwork/cosmos.jpg',
});

const KNOWN_SLUGS = new Set([
  'sintel', 'fleischer', 'boxing', 'scifi', 'clockwork', 'forest',
  'noir', 'cosmos', 'cyberpunk', 'concert', 'nature', 'arena',
]);

const resolveWorkbenchArt = (id: string, artSlug: unknown, fallback: unknown): string | undefined => {
  const slugFile = typeof artSlug === 'string' && KNOWN_SLUGS.has(artSlug) ? `artwork/${artSlug}.jpg` : null;
  const file = slugFile ?? ANCHOR_ART_FILES[id] ?? null;

  if (file) {
    return typeof window !== 'undefined' ? resolveStaticAssetUrl(file) : `./${file}`;
  }

  return typeof fallback === 'string' ? fallback : undefined;
};

const hydrateWorkbenchItem = (raw: RawMediaItemInput, idx: number): WorkbenchSampleItem => {
  const id = String(raw.id ?? `item-${idx + 1}`);
  const resolvedArt = resolveWorkbenchArt(id, raw['artSlug'], raw.posterUrl);
  const progressPct =
    typeof raw.durationSec === 'number' && raw.durationSec > 0 && typeof raw.resumeSec === 'number' && raw.resumeSec > 0
      ? Math.min(100, Math.round((raw.resumeSec / raw.durationSec) * 100))
      : undefined;

  return {
    id,
    title: String(raw.title ?? 'OpenClient Title'),
    kind: String(raw.kind ?? 'MEDIA'),
    category: inferCatalogCategory(raw.genres, raw.isLive),
    rating: String(raw.rating ?? 'PG'),
    year: Number(raw.year ?? 2026),
    durationSec: Number(raw.durationSec ?? 1200),
    durationLabel: raw.isLive ? 'LIVE' : `${Math.max(1, Math.round(Number(raw.durationSec ?? 1200) / 60))}m`,
    isLive: Boolean(raw.isLive),
    hasEmbeddedSubtitles: Boolean(raw.hasEmbeddedSubtitles),
    streamUrl: String(raw['streamUrl'] ?? WORKBENCH_DEMO_STREAM),
    streamFormat: normalizeStreamFormat(raw['streamFormat']),
    ...(Array.isArray(raw.seasons) && raw.seasons.length > 0 ? { seasons: raw.seasons } : {}),
    ...(Array.isArray(raw.episodes) && raw.episodes.length > 0 ? { episodes: raw.episodes } : {}),
    ...(resolvedArt !== undefined ? { posterUrl: resolvedArt, backdropUrl: resolvedArt } : {}),
    ...(typeof raw.previewUrl === 'string' ? { previewUrl: raw.previewUrl } : {}),
    ...(progressPct !== undefined ? { progressPct } : {}),
    synopsis: String(raw.synopsis ?? ''),
    ...(raw.skipSegments ? { skipSegments: [...raw.skipSegments] } : {}),
  };
};

export const SAMPLE_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze(
  DEFAULT_SEED_ITEMS.map(hydrateWorkbenchItem),
);

/** Expands the workbench catalog to N deterministic items for Browse load/memory-reclamation stress demos. */
export const buildWorkbenchLoadItems = (targetCount: number): WorkbenchSampleItem[] => {
  return buildLoadTestCatalog(DEFAULT_SEED_ITEMS, targetCount).map(hydrateWorkbenchItem);
};
