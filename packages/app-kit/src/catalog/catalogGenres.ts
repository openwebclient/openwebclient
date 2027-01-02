import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';
import { isObjectLike } from '@openwebclient/ui-kit';
import type {
  CatalogFilterOption,
  CatalogStreamFormat,
} from './types.ts';

/** Normalized catalog media category bucket identifiers. */
export const CATALOG_CATEGORY_ID = /*#__PURE__*/ Object.freeze({
  ANIME: 'anime',
  COMBAT: 'combat',
  SCIFI: 'scifi',
  NOIR: 'noir',
  DOCUMENTARY: 'documentary',
  MUSIC: 'music',
  SPORTS: 'sports',
  LIVE: 'live',
} as const);

/** Normalized catalog media category bucket identifier. */
export type CatalogCategoryId = (typeof CATALOG_CATEGORY_ID)[keyof typeof CATALOG_CATEGORY_ID];

/** Ordered canonical catalog media category bucket identifiers. */
export const CATALOG_CATEGORY_IDS: readonly CatalogCategoryId[] = freezeEnumValues(CATALOG_CATEGORY_ID);

/** Runtime type guard verifying whether a value is a canonical `CatalogCategoryId`. */
export const isCatalogCategoryId = createEnumGuard(CATALOG_CATEGORY_IDS);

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
  [CATALOG_CATEGORY_ID.ANIME]: 'Open Anime & Classic Animation',
  [CATALOG_CATEGORY_ID.COMBAT]: 'Classic Boxing & Combat Sports',
  [CATALOG_CATEGORY_ID.SCIFI]: 'Sci-Fi & Cyberpunk Cinema',
  [CATALOG_CATEGORY_ID.NOIR]: 'Classic Cinema & Film Noir',
  [CATALOG_CATEGORY_ID.DOCUMENTARY]: 'Space, Science & Nature Documentaries',
  [CATALOG_CATEGORY_ID.MUSIC]: 'Concerts & Music',
  [CATALOG_CATEGORY_ID.SPORTS]: 'Sports Arena',
  [CATALOG_CATEGORY_ID.LIVE]: 'Live Broadcasts',
});

const CATEGORY_PATTERNS: ReadonlyArray<readonly [CatalogCategoryId, RegExp]> = [
  [CATALOG_CATEGORY_ID.COMBAT, /boxing|combat|mma/],
  [CATALOG_CATEGORY_ID.NOIR, /noir|thriller/],
  [CATALOG_CATEGORY_ID.MUSIC, /music|concert|ambient/],
  [CATALOG_CATEGORY_ID.SPORTS, /arena|sports/],
  [CATALOG_CATEGORY_ID.ANIME, /anime|fantasy/],
  [CATALOG_CATEGORY_ID.DOCUMENTARY, /documentary|science|nature|space/],
];

/** Classifies a catalog item into a canonical OpenClient genre bucket from its `genres` and `isLive` flag. */
export const inferCatalogCategory = (genres: readonly string[] | undefined, isLive = false): CatalogCategoryId => {
  if (isLive) return CATALOG_CATEGORY_ID.LIVE;
  const joined = (genres ?? []).join(' ').toLowerCase();
  return CATEGORY_PATTERNS.find(([, rx]) => rx.test(joined))?.[0] ?? CATALOG_CATEGORY_ID.SCIFI;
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
