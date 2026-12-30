import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import {
  inferCatalogCategory,
  normalizeStreamFormat,
} from '@openwebclient/app-kit/catalog';
import {
  buildLoadTestCatalog,
  DEFAULT_SEED_ITEMS,
  OPEN_REFERENCE_STREAM_CATALOG,
  resolveSeedArtworkFile,
} from '@openwebclient/backend-mock';
import type { RawMediaItemInput } from '@openwebclient/data-types/media';
import type { WorkbenchSampleItem } from '../../../shared/index.ts';

export type { WorkbenchSampleItem } from '../../../shared/index.ts';

export const WORKBENCH_DEMO_STREAM = OPEN_REFERENCE_STREAM_CATALOG.sintel.url;

const resolveWorkbenchArt = (id: string, artSlug: unknown, fallback: unknown): string | undefined => {
  const file = resolveSeedArtworkFile(id, artSlug);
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

/** Appends exact `cloneCount` deterministic clones onto `baseItems` (falling back to `SAMPLE_ITEMS` when empty). */
export const appendWorkbenchLoadClones = (
  baseItems: ReadonlyArray<WorkbenchSampleItem>,
  cloneCount: number,
): WorkbenchSampleItem[] => {
  const source = baseItems.length > 0 ? baseItems : SAMPLE_ITEMS;
  const safeClones = Math.max(0, Math.min(5000, Math.floor(cloneCount)));
  if (safeClones <= 0 || source.length === 0) return [...source];

  const out: WorkbenchSampleItem[] = [...source];
  for (let idx = 0; idx < safeClones; idx += 1) {
    const src = source[idx % source.length];
    if (!src) break;
    const cycle = Math.floor(idx / source.length) + 2;
    out.push({
      ...src,
      id: `${src.id}-vol${cycle}-${out.length}`,
      title: `${src.title} [Load-Test Clone #${cycle}]`,
    });
  }
  return out;
};

/** Expands the workbench catalog to N deterministic items for Browse load/memory-reclamation stress demos. */
export const buildWorkbenchLoadItems = (targetCount: number): WorkbenchSampleItem[] => {
  return buildLoadTestCatalog(DEFAULT_SEED_ITEMS, targetCount).map(hydrateWorkbenchItem);
};
