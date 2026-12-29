import { isAppViewId } from './manifest.ts';
import type {
  AppViewId,
  CoreAppViewId,
  ExtendedAppViewId,
  LazyViewLoader,
  ViewLifecycleModule,
  ViewRendererOrModule,
} from './types.ts';

/** Configuration for `createTieredViewRegistry` enforcing compile-time exhaustiveness across all 39 views. */
export interface TieredViewRegistryConfig<TCtx = unknown> {
  readonly core: Readonly<Record<CoreAppViewId, LazyViewLoader<TCtx>>>;
  readonly loadExtended: () => Promise<Readonly<Record<ExtendedAppViewId, LazyViewLoader<TCtx>>>>;
}

/** Normalized view lifecycle adapter returned by `TieredViewRegistry`. */
export type ResolvedViewEntry<TCtx = unknown> = ViewLifecycleModule<TCtx>;

/** Tiered lazy view registry with synchronous cache lookup and in-flight deduplication. */
export interface TieredViewRegistry<TCtx = unknown> {
  getCached(view: AppViewId): ResolvedViewEntry<TCtx> | null;
  load(view: AppViewId): Promise<ResolvedViewEntry<TCtx>>;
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

const isCoreView = (view: AppViewId, core: object): view is CoreAppViewId =>
  Object.prototype.hasOwnProperty.call(core, view);

/**
 * Creates a tiered lazy view registry enforcing compile-time exhaustiveness for
 * all 13 `CoreAppViewId`s upfront and all 26 `ExtendedAppViewId`s in a deferred chunk.
 */
export const createTieredViewRegistry = <TCtx = unknown>(
  config: TieredViewRegistryConfig<TCtx>,
): TieredViewRegistry<TCtx> => {
  const cache = new Map<AppViewId, ResolvedViewEntry<TCtx>>();
  const inFlight = new Map<AppViewId, Promise<ResolvedViewEntry<TCtx>>>();
  let extendedLoadersPromise: Promise<Readonly<Record<ExtendedAppViewId, LazyViewLoader<TCtx>>>> | null = null;

  const getExtendedLoaders = (): Promise<Readonly<Record<ExtendedAppViewId, LazyViewLoader<TCtx>>>> => {
    if (!extendedLoadersPromise) {
      extendedLoadersPromise = config.loadExtended().catch((err: unknown) => {
        extendedLoadersPromise = null;
        throw err;
      });
    }
    return extendedLoadersPromise;
  };

  const resolveLoader = async (view: AppViewId): Promise<LazyViewLoader<TCtx>> => {
    if (isCoreView(view, config.core)) {
      return config.core[view];
    }
    const extended = await getExtendedLoaders();
    const holder: object = extended;
    const loader: LazyViewLoader<TCtx> | undefined = Reflect.get(holder, view);
    return loader ?? config.core.home;
  };

  const load = (view: AppViewId): Promise<ResolvedViewEntry<TCtx>> => {
    const resolvedView: AppViewId = isAppViewId(view) ? view : 'home';
    const cached = cache.get(resolvedView);
    if (cached) return Promise.resolve(cached);

    const active = inFlight.get(resolvedView);
    if (active) return active;

    const task = resolveLoader(resolvedView)
      .then((loader) => loader())
      .then((loaded) => {
        const normalized = normalizeViewModule(loaded);
        cache.set(resolvedView, normalized);
        inFlight.delete(resolvedView);
        return normalized;
      })
      .catch((err: unknown) => {
        inFlight.delete(resolvedView);
        throw err;
      });

    inFlight.set(resolvedView, task);
    return task;
  };

  return {
    getCached: (view) => cache.get(view) ?? null,
    load,
  };
};
