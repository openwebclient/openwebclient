import { renderHomeView } from '../routes/home/index.ts';
import type { WorkbenchViewId, WorkbenchViewRenderer } from '../shared/index.ts';

type WorkbenchRouteLoader = () => Promise<WorkbenchViewRenderer>;

const CORE_LOADERS: Readonly<Partial<Record<WorkbenchViewId, WorkbenchRouteLoader>>> = {
  home: async () => renderHomeView,
  browse: async () => (await import('../routes/browse/index.ts')).renderBrowseView,
  'live-tv': async () => (await import('../routes/live-tv/index.ts')).renderLiveTvView,
  'open-media': async () => (await import('../routes/open-media/index.ts')).renderOpenMediaView,
  comics: async () => (await import('../routes/comics/index.ts')).renderComicsView,
  reader: async () => (await import('../routes/reader/index.ts')).renderReaderView,
  details: async () => (await import('../routes/details/index.ts')).renderDetailsView,
  library: async () => (await import('../routes/library/index.ts')).renderLibraryView,
  player: async () => (await import('../routes/player/index.ts')).renderPlayerView,
  search: async () => (await import('../routes/search/index.ts')).renderSearchView,
  watchlist: async () => (await import('../routes/watchlist/index.ts')).renderWatchlistView,
  profiles: async () => (await import('../routes/profiles/index.ts')).renderProfilesView,
  settings: async () => (await import('../routes/settings/index.ts')).renderSettingsView,
};

const rendererCache = new Map<WorkbenchViewId, WorkbenchViewRenderer>([['home', renderHomeView]]);
const inFlight = new Map<WorkbenchViewId, Promise<WorkbenchViewRenderer>>();

/** Returns the cached route renderer synchronously when the view chunk has already loaded. */
export const getCachedWorkbenchRouteRenderer = (view: WorkbenchViewId): WorkbenchViewRenderer | null => {
  return rendererCache.get(view) ?? null;
};

/** Dynamically imports and caches the lazy route renderer for `view`, falling back to Home. */
export const loadWorkbenchRouteRenderer = async (view: WorkbenchViewId): Promise<WorkbenchViewRenderer> => {
  const cached = rendererCache.get(view);
  if (cached) return cached;

  const active = inFlight.get(view);
  if (active) return active;

  const coreLoader = CORE_LOADERS[view];
  const loader: WorkbenchRouteLoader = coreLoader
    ? coreLoader
    : async () => (await (await import('./extendedRouteLoaders.ts')).loadExtendedWorkbenchRoute(view)) ?? renderHomeView;

  const task = loader()
    .then((fn) => {
      rendererCache.set(view, fn);
      inFlight.delete(view);
      return fn;
    })
    .catch((err: unknown) => {
      inFlight.delete(view);
      throw err;
    });

  inFlight.set(view, task);
  return task;
};
