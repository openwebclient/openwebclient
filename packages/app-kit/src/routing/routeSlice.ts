import type { ComponentGroupId, RouteLayoutVariant, RouteMountPolicy, RouteTier } from './enums.ts';

export type { ComponentGroupId, RouteLayoutVariant, RouteMountPolicy, RouteTier };

/** Single-source-of-truth route slice pairing URL patterns with layout, mount, and chunk metadata. */
export interface RouteSlice<
  TId extends string = string,
  TTier extends RouteTier = RouteTier,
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
  const TTier extends RouteTier,
>(
  slice: RouteSlice<TId, TTier>,
): RouteSlice<TId, TTier> =>
  Object.freeze({
    ...slice,
    paths: Object.freeze(slice.paths),
    componentGroups: Object.freeze(slice.componentGroups),
  });
