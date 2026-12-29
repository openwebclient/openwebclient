import type { MediaItem } from '@openwebclient/data-types/media';
import type { StructuredLogger } from '@openwebclient/data-types/runtime';
import { normalizeMediaItem, type RawMediaItemInput } from './contract.ts';

/** Summary of healthy, healed, and quarantined entries after catalog sanitization. */
export interface QuarantineCatalogResult {
  readonly items: MediaItem[];
  readonly healedCount: number;
  readonly quarantinedCount: number;
  readonly allCorrupt: boolean;
}

const isPlainRecord = (value: unknown): value is Record<string, unknown> => {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
};

const toRawMediaInput = (rec: Record<string, unknown>): RawMediaItemInput => {
  const strOrUndef = (k: string): string | undefined => {
    const v = rec[k];
    return typeof v === 'string' ? v : undefined;
  };
  const numOrUndef = (k: string): number | undefined => {
    const v = rec[k];
    return typeof v === 'number' ? v : undefined;
  };
  const boolOrUndef = (k: string): boolean | undefined => {
    const v = rec[k];
    return typeof v === 'boolean' ? v : undefined;
  };

  const synopsis = strOrUndef('synopsis');
  const year = numOrUndef('year');
  const durationSec = numOrUndef('durationSec');
  const resumeSec = numOrUndef('resumeSec');

  const isLive = boolOrUndef('isLive');
  const played = boolOrUndef('played');
  const isFavorite = boolOrUndef('isFavorite');
  const streamUrl = strOrUndef('streamUrl');

  const streamFormat = strOrUndef('streamFormat');
  const posterUrl = strOrUndef('posterUrl');
  const backdropUrl = strOrUndef('backdropUrl');
  const previewUrl = strOrUndef('previewUrl');
  const artSlug = strOrUndef('artSlug');

  return {
    ...(synopsis !== undefined ? { synopsis } : {}),
    ...(year !== undefined ? { year } : {}),
    ...(durationSec !== undefined ? { durationSec } : {}),
    ...(resumeSec !== undefined ? { resumeSec } : {}),
    ...(isLive !== undefined ? { isLive } : {}),
    ...(played !== undefined ? { played } : {}),
    ...(isFavorite !== undefined ? { isFavorite } : {}),
    ...(streamUrl !== undefined ? { streamUrl } : {}),
    ...(streamFormat !== undefined ? { streamFormat } : {}),
    ...(posterUrl !== undefined ? { posterUrl } : {}),
    ...(backdropUrl !== undefined ? { backdropUrl } : {}),
    ...(previewUrl !== undefined ? { previewUrl } : {}),
    ...(artSlug !== undefined ? { artSlug } : {}),
  };
};

/**
 * Self-healing catalog item normalization boundary (RFC-001 §8.4).
 * Repairs missing optional metadata with safe typed defaults; returns `null`
 * when an entry lacks a valid non-empty `id` so callers can quarantine it.
 */
export const normalizeCatalogItem = (
  raw: unknown,
  logger?: Pick<StructuredLogger, 'warn'> | null,
): { item: MediaItem | null; healed: boolean } => {
  if (!isPlainRecord(raw)) {
    logger?.warn('Quarantined non-object catalog item', { rawType: typeof raw });
    return { item: null, healed: false };
  }
  const id = typeof raw['id'] === 'string' ? raw['id'].trim() : '';
  if (!id) {
    logger?.warn('Quarantined catalog item missing required id', { keys: Object.keys(raw) });
    return { item: null, healed: false };
  }

  let healed = false;
  let title = typeof raw['title'] === 'string' ? raw['title'].trim() : '';
  if (!title) {
    title = `Untitled (${id})`;
    healed = true;
    logger?.warn('Healed missing catalog item title', { id });
  }

  const normalized = normalizeMediaItem({
    ...toRawMediaInput(raw),
    id,
    title,
    kind: typeof raw['kind'] === 'string' && raw['kind'] ? raw['kind'] : 'SERIES',
    rating: typeof raw['rating'] === 'string' && raw['rating'] ? raw['rating'] : 'NR',
    durationLabel:
      typeof raw['durationLabel'] === 'string' && raw['durationLabel']
        ? raw['durationLabel']
        : '45m',
  });

  return { item: normalized, healed };
};

/**
 * Filters corrupt entries from upstream catalog lists without crashing healthy
 * siblings, emitting a loud diagnostic error only if zero healthy items remain.
 */
export const quarantineCorruptCatalogItems = (
  rawItems: ReadonlyArray<unknown>,
  logger?: Pick<StructuredLogger, 'warn' | 'error'> | null,
): QuarantineCatalogResult => {
  const items: MediaItem[] = [];
  let healedCount = 0;
  let quarantinedCount = 0;

  for (const raw of rawItems) {
    const { item, healed } = normalizeCatalogItem(raw, logger);
    if (!item) {
      quarantinedCount += 1;
      continue;
    }
    if (healed) healedCount += 1;
    items.push(item);
  }

  const allCorrupt = rawItems.length > 0 && items.length === 0;
  if (allCorrupt) {
    logger?.error('ALL CATALOG ITEMS CORRUPTED ERROR: zero healthy entries survived quarantine', {
      totalReceived: rawItems.length,
      quarantinedCount,
    });
  }

  return Object.freeze({ items, healedCount, quarantinedCount, allCorrupt });
};
