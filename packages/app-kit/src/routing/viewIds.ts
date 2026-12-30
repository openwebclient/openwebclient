import { ALL_ROUTE_SLICES } from './slices.ts';
import type { AppViewId } from './types.ts';

type UpperSnakeCase<S extends string> = S extends `${infer Head}-${infer Tail}`
  ? `${Uppercase<Head>}_${UpperSnakeCase<Tail>}`
  : Uppercase<S>;

/** Mapped constant dictionary type derived mechanically from `AppViewId`. */
export type AppViewIdMap = {
  readonly [K in AppViewId as UpperSnakeCase<K>]: K;
};

const isAppViewIdMap = (map: Record<string, string>): map is AppViewIdMap =>
  ALL_ROUTE_SLICES.every((slice) => slice.id.toUpperCase().replace(/-/g, '_') in map);

const buildAppViewIds = (): AppViewIdMap => {
  const map: Record<string, string> = {};
  for (const slice of ALL_ROUTE_SLICES) {
    map[slice.id.toUpperCase().replace(/-/g, '_')] = slice.id;
  }
  if (!isAppViewIdMap(map)) throw new Error();
  return Object.freeze(map);
};

/** Canonical 39-route view identifier constants derived mechanically from `ALL_ROUTE_SLICES`. */
export const APP_VIEW_ID: AppViewIdMap = /*#__PURE__*/ buildAppViewIds();
