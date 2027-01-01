import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';
import { isObjectLike } from '@openwebclient/ui-kit';
import type {
  CatalogCategoryId,
  CatalogFilterOption,
  CatalogStreamFormat,
} from './types.ts';

/** Canonical normalized playback stream container formats. */
export const CATALOG_STREAM_FORMAT = /*#__PURE__*/ Object.freeze({
  DASH: 'dash',
  HLS: 'hls',
  DIRECT: 'direct',
} as const);

/** Ordered canonical playback stream container formats. */
export const CATALOG_STREAM_FORMATS: readonly CatalogStreamFormat[] = freezeEnumValues(CATALOG_STREAM_FORMAT);
/** Runtime type guard verifying whether a value is a canonical `CatalogStreamFormat`. */
export const isCatalogStreamFormat = createEnumGuard(CATALOG_STREAM_FORMATS);

/** Canonical genre filter pills shared between Workbench and composer `/browse` screens. */
export const CATALOG_GENRE_FILTERS: ReadonlyArray<CatalogFilterOption> = Object.freeze([
  ['all', 'All Titles'],
  ['anime', 'Anime & Animation'],
  ['combat', 'Boxing & Combat'],
  ['scifi', 'Sci-Fi & Cyber'],
  ['noir', 'Film Noir'],
  ['documentary', 'Space & Nature'],
  ['music', 'Concerts & Music'],
  ['sports', 'Sports Arena'],
]);

/** Canonical catalog virtualization / stress-test scale stops. */
export const CATALOG_LOAD_TEST_SCALES: ReadonlyArray<readonly [number, string]> = Object.freeze([
  [0, 'Curated · Real Catalog'],
  [108, 'Load Test · 108 Clones'],
  [250, 'Load Test · 250 Clones'],
  [500, 'Stress · 500 Clones'],
]);

/** Human-readable display labels keyed by canonical `CatalogCategoryId`. */
export const CATALOG_CATEGORY_LABELS: Readonly<Record<CatalogCategoryId, string>> = Object.freeze({
  anime: 'Open Anime & Classic Animation',
  combat: 'Classic Boxing & Combat Sports',
  scifi: 'Sci-Fi & Cyberpunk Cinema',
  noir: 'Classic Cinema & Film Noir',
  documentary: 'Space, Science & Nature Documentaries',
  music: 'Concerts & Music',
  sports: 'Sports Arena',
  live: 'Live Broadcasts',
});

const CATEGORY_PATTERNS: ReadonlyArray<readonly [CatalogCategoryId, RegExp]> = [
  ['combat', /boxing|combat|mma/],
  ['noir', /noir|thriller/],
  ['music', /music|concert|ambient/],
  ['sports', /arena|sports/],
  ['anime', /anime|fantasy/],
  ['documentary', /documentary|science|nature|space/],
];

/** Classifies a catalog item into a canonical OpenClient genre bucket from its `genres` and `isLive` flag. */
export const inferCatalogCategory = (genres: readonly string[] | undefined, isLive = false): CatalogCategoryId => {
  if (isLive) return 'live';
  const joined = (genres ?? []).join(' ').toLowerCase();
  return CATEGORY_PATTERNS.find(([, rx]) => rx.test(joined))?.[0] ?? 'scifi';
};

/** Normalizes arbitrary backend stream format values onto `'dash' | 'hls' | 'direct'`. */
export const normalizeStreamFormat = (raw: unknown): CatalogStreamFormat => {
  const s = String(raw ?? CATALOG_STREAM_FORMAT.DASH).toLowerCase();
  return isCatalogStreamFormat(s) ? s : CATALOG_STREAM_FORMAT.DASH;
};

/** Reads a `data-*` attribute from the closest DOM ancestor matching `selector`. */
export const readClosestDataAttr = (target: EventTarget | null, selector: string, attrKey: string): string | undefined => {
  if (!isObjectLike(target)) return undefined;
  const closestFn: unknown = Reflect.get(target, 'closest');
  if (typeof closestFn !== 'function') return undefined;

  const matched: unknown = Reflect.apply(closestFn, target, [selector]);
  if (!isObjectLike(matched)) return undefined;
  const dataset: unknown = Reflect.get(matched, 'dataset');
  const val: unknown = isObjectLike(dataset) ? Reflect.get(dataset, attrKey) : undefined;
  return typeof val === 'string' ? val : undefined;
};
