/** Layout variant applied to `<main>` for a given route view. */
export type RouteLayoutVariant = 'cinema-bleed' | 'catalog-grid' | 'theater' | 'utility';

/** View host lifecycle policy governing DOM preservation across route transitions. */
export type RouteMountPolicy = 'replace' | 'keep-alive' | 'managed-slot';

/** Logical Web Component domain group for on-demand registration and chunk splitting. */
export type ComponentGroupId = 'shell' | 'discovery' | 'player' | 'account' | 'live' | 'books' | 'music' | 'admin';

/** Single-source-of-truth route slice pairing URL patterns with layout, mount, and chunk metadata. */
export interface RouteSlice<
  TId extends string = string,
  TTier extends 'core' | 'extended' = 'core' | 'extended',
> {
  readonly id: TId;
  readonly tier: TTier;
  readonly paths: readonly [string, ...string[]];
  readonly label: string;
  readonly navGroup: string | null;
  readonly componentGroups: readonly ComponentGroupId[];
  readonly layoutVariant: RouteLayoutVariant;
  readonly mountPolicy: RouteMountPolicy;
  readonly needsPlaybackEngine: boolean;
}

/** Defines and freezes a canonical `RouteSlice`, preserving literal `id` and `tier` types. */
export const defineRoute = <
  const TId extends string,
  const TTier extends 'core' | 'extended',
>(
  slice: RouteSlice<TId, TTier>,
): RouteSlice<TId, TTier> =>
  Object.freeze({
    ...slice,
    paths: Object.freeze(slice.paths),
    componentGroups: Object.freeze(slice.componentGroups),
  });
