import type { ComponentGroupId, RouteLayoutVariant, RouteMountPolicy, RouteTier } from './enums.ts';
import type { RouteSlice } from './routeSlice.ts';
import type { CORE_ROUTE_SLICES, EXTENDED_ROUTE_SLICES } from './slices.ts';

export type { ComponentGroupId, RouteLayoutVariant, RouteMountPolicy, RouteSlice, RouteTier };

/** Canonical core shared route view identifiers derived from `CORE_ROUTE_SLICES`. */
export type CoreAppViewId = (typeof CORE_ROUTE_SLICES)[number]['id'];

/** Extended shared route view identifiers derived from `EXTENDED_ROUTE_SLICES`. */
export type ExtendedAppViewId = (typeof EXTENDED_ROUTE_SLICES)[number]['id'];

/** Canonical union of all 39 shared OpenClient application route view identifiers. */
export type AppViewId = CoreAppViewId | ExtendedAppViewId;

/** Backwards-compatible alias for `AppViewId`. */
export type SharedAppViewId = AppViewId;

/** Single-source-of-truth descriptor for a canonical OpenClient route view. */
export type RouteDescriptor<TView extends AppViewId = AppViewId> = RouteSlice<TView>;

/** Route metadata entry pairing a URL pattern with its view ID and optional label. */
export interface AppRouteMeta<TView extends string = string> {
  readonly path: string;
  readonly view: TView;
  readonly label?: string;
}

/** Compiled route entry carrying 1-hop layout, mount policy, playback, and component-group metadata. */
export interface CompiledRoute<TView extends AppViewId = AppViewId> extends AppRouteMeta<TView> {
  readonly tier: RouteTier;
  readonly navGroup: string | null;
  readonly componentGroups: readonly ComponentGroupId[];
  readonly layoutVariant: RouteLayoutVariant;
  readonly mountPolicy: RouteMountPolicy;
  readonly needsPlaybackEngine: boolean;
}

/** Compiled route entry bound to a lazy view loader and optional component loader for 1-hop resolution. */
export interface BoundRoute<TCtx = unknown, TView extends AppViewId = AppViewId> extends CompiledRoute<TView> {
  readonly loadView: () => Promise<ViewLifecycleModule<TCtx>>;
  readonly getCachedView?: () => ViewLifecycleModule<TCtx> | null;
  readonly ensureComponents?: () => Promise<unknown>;
  readonly areComponentsLoaded?: () => boolean;
}

/** Resolved route match containing the canonical route entry and decoded path params. */
export interface AppRouteMatch<TRoute extends AppRouteMeta = AppRouteMeta> {
  readonly matched: TRoute;
  readonly params: Readonly<Record<string, string>>;
}

/** Primary navigation destination rendered inside `<sbc-side-nav>`. */
export interface AppNavItem {
  readonly path: string;
  readonly label: string;
}

/** Capability flags controlling conditional navigation items. */
export interface AppNavCapabilityFlags {
  readonly multiLibrary?: boolean;
  readonly liveTvEpg?: boolean;
  readonly serverAdmin?: boolean;
}

/** Options for building capability-driven primary navigation items. */
export interface BuildAppNavItemsOptions {
  readonly capabilities?: AppNavCapabilityFlags;
  readonly labels?: Readonly<Record<string, string>>;
  readonly includeLibraries?: boolean;
  readonly includeLiveTv?: boolean;
  readonly includeComics?: boolean;
  readonly includePlayer?: boolean;
  readonly includeServers?: boolean;
  readonly includeAuth?: boolean;
  readonly includeAdminOrPlans?: boolean;
  readonly extraItems?: ReadonlyArray<AppNavItem>;
}

/** Lifecycle-capable view module returned by lazy view loaders. */
export interface ViewLifecycleModule<TCtx = unknown> {
  mount(host: HTMLElement, ctx: TCtx): void | Promise<void>;
  update?(host: HTMLElement, ctx: TCtx): void | Promise<void>;
  unmount?(host: HTMLElement): void;
}

/** Function-style or lifecycle-object view renderer accepted by `createTieredViewRegistry`. */
export type ViewRendererOrModule<TCtx = unknown> =
  | ((ctx: TCtx) => void | Promise<void>)
  | ViewLifecycleModule<TCtx>;

/** Lazy dynamic-import loader for a single route view. */
export type LazyViewLoader<TCtx = unknown> = () => Promise<ViewRendererOrModule<TCtx>>;
