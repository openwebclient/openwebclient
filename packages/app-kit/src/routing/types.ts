import type { APP_VIEW_ID } from './viewIds.ts';

/** Canonical union of all 39 shared OpenClient application route view identifiers. */
export type AppViewId = (typeof APP_VIEW_ID)[keyof typeof APP_VIEW_ID];

/** Canonical core shared route view identifiers across OpenClient workbench and composer apps. */
export type CoreAppViewId =
  | 'home'
  | 'browse'
  | 'library'
  | 'details'
  | 'player'
  | 'live-tv'
  | 'comics'
  | 'reader'
  | 'watchlist'
  | 'open-media'
  | 'search'
  | 'profiles'
  | 'settings';

/** Extended shared route view identifiers lifted from composer applications. */
export type ExtendedAppViewId = Exclude<AppViewId, CoreAppViewId>;

/** Backwards-compatible alias for `AppViewId`. */
export type SharedAppViewId = AppViewId;

/** Layout variant applied to `<main>` for a given route view. */
export type RouteLayoutVariant = 'cinema-bleed' | 'catalog-grid' | 'theater' | 'utility';

/** View host lifecycle policy governing DOM preservation across route transitions. */
export type RouteMountPolicy = 'replace' | 'keep-alive' | 'managed-slot';

/** Logical Web Component domain group for on-demand registration and chunk splitting. */
export type ComponentGroupId = 'shell' | 'discovery' | 'player' | 'account' | 'live' | 'books' | 'music' | 'admin';

/** Single-source-of-truth descriptor for a canonical OpenClient route view. */
export interface RouteDescriptor<TView extends AppViewId = AppViewId> {
  readonly id: TView;
  readonly tier: 'core' | 'extended';
  readonly paths: readonly [string, ...string[]];
  readonly label: string;
  readonly navGroup: string | null;
  readonly componentGroups: readonly ComponentGroupId[];
  readonly layoutVariant: RouteLayoutVariant;
  readonly mountPolicy: RouteMountPolicy;
  readonly needsPlaybackEngine: boolean;
}

/** Route metadata entry pairing a URL pattern with its view ID and optional label. */
export interface AppRouteMeta<TView extends string = string> {
  readonly path: string;
  readonly view: TView;
  readonly label?: string;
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
