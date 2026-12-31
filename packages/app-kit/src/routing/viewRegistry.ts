import { isAppViewId } from './manifest.ts';
import { CORE_ROUTE_SLICES } from './slices.ts';
import type {
  AppRouteMeta,
  AppViewId,
  CoreAppViewId,
  ExtendedAppViewId,
  LazyViewLoader,
  ViewLifecycleModule,
  ViewRendererOrModule,
} from './types.ts';

const CORE_VIEW_IDS = new Set<string>(CORE_ROUTE_SLICES.map((s) => s.id));

/** Typed error thrown when a route or caller requests a view ID missing from `viewRegistry`. */
export class UnknownViewError extends Error {
  readonly view: string;

  constructor(view: string, message?: string) {
    super(message ?? `Unknown view "${view}" in viewRegistry`);
    this.name = 'UnknownViewError';
    this.view = view;
  }
}

/** Configuration for `createTieredViewRegistry` enforcing compile-time exhaustiveness across all 39 views. */
export interface TieredViewRegistryConfig<
  TCtx = unknown,
  TCoreView extends string = CoreAppViewId,
  TExtendedView extends string = ExtendedAppViewId,
> {
  readonly core: Readonly<Record<TCoreView, LazyViewLoader<TCtx>>>;
  readonly loadExtended: () => Promise<Readonly<Record<TExtendedView, LazyViewLoader<TCtx>>>>;
}

/** Normalized view lifecycle adapter returned by `TieredViewRegistry`. */
export type ResolvedViewEntry<TCtx = unknown> = ViewLifecycleModule<TCtx>;

/** Tiered lazy view registry with synchronous cache lookup and in-flight deduplication. */
export interface TieredViewRegistry<TCtx = unknown, TView extends string = AppViewId> {
  getCached(view: TView): ResolvedViewEntry<TCtx> | null;
  load(view: TView): Promise<ResolvedViewEntry<TCtx>>;
  has?(view: string): boolean;
}

const normalizeViewModule = <TCtx>(loaded: ViewRendererOrModule<TCtx>): ResolvedViewEntry<TCtx> => {
  if (typeof loaded === 'function') {
    return {
      mount: (_host, ctx) => loaded(ctx),
      update: (_host, ctx) => loaded(ctx),
    };
  }
  return loaded;
};

const hasOwnView = <TKey extends string>(
  view: string,
  map: Readonly<Record<TKey, unknown>>,
): view is TKey => Object.prototype.hasOwnProperty.call(map, view);

/**
 * Creates a tiered lazy view registry enforcing compile-time exhaustiveness for
 * all 13 `CoreAppViewId`s upfront and all 26 `ExtendedAppViewId`s in a deferred chunk.
 */
export const createTieredViewRegistry = <
  TCtx = unknown,
  TCoreView extends string = CoreAppViewId,
  TExtendedView extends string = ExtendedAppViewId,
>(
  config: TieredViewRegistryConfig<TCtx, TCoreView, TExtendedView>,
): TieredViewRegistry<TCtx, TCoreView | TExtendedView> => {
  type TView = TCoreView | TExtendedView;
  const cache = new Map<TView, ResolvedViewEntry<TCtx>>();
  const inFlight = new Map<TView, Promise<ResolvedViewEntry<TCtx>>>();
  let extendedLoadersPromise: Promise<Readonly<Record<TExtendedView, LazyViewLoader<TCtx>>>> | null = null;

  const getExtendedLoaders = (): Promise<Readonly<Record<TExtendedView, LazyViewLoader<TCtx>>>> => {
    if (!extendedLoadersPromise) {
      extendedLoadersPromise = config.loadExtended().catch((err: unknown) => {
        extendedLoadersPromise = null;
        throw err;
      });
    }
    return extendedLoadersPromise;
  };

  const resolveLoader = async (view: TView): Promise<LazyViewLoader<TCtx>> => {
    if (hasOwnView(view, config.core)) return config.core[view];
    const extended = await getExtendedLoaders();
    if (hasOwnView(view, extended)) return extended[view];
    throw new UnknownViewError(view);
  };

  const load = (view: TView): Promise<ResolvedViewEntry<TCtx>> => {
    const cached = cache.get(view);
    if (cached) return Promise.resolve(cached);

    const active = inFlight.get(view);
    if (active) return active;

    const task = resolveLoader(view)
      .then((loader) => loader())
      .then((loaded) => {
        const normalized = normalizeViewModule(loaded);
        cache.set(view, normalized);
        inFlight.delete(view);
        return normalized;
      })
      .catch((err: unknown) => {
        inFlight.delete(view);
        throw err;
      });

    inFlight.set(view, task);
    return task;
  };

  const has = (view: string): boolean => {
    if (hasOwnView(view, config.core)) return true;
    return !CORE_VIEW_IDS.has(view) && isAppViewId(view);
  };

  return {
    getCached: (view) => cache.get(view) ?? null,
    load,
    has,
  };
};

/** Fail-fast boot/test assertion verifying every `route.view` is covered by `viewRegistry`. */
export const assertRoutesCoveredByRegistry = <TCtx, TView extends string>(
  routes: ReadonlyArray<AppRouteMeta<TView>>,
  viewRegistry: TieredViewRegistry<TCtx, TView>,
): void => {
  for (const route of routes) {
    const covered = viewRegistry.has ? viewRegistry.has(route.view) : isAppViewId(route.view);
    if (!covered) {
      throw new UnknownViewError(
        route.view,
        `Route "${route.path}" references view "${route.view}" which is not registered in viewRegistry`,
      );
    }
  }
};
