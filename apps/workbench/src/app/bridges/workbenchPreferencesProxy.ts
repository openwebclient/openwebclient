import type { ClientState, ReactiveStore } from '@openwebclient/core';
import type { LazyPreferencesHandle } from './lazyPreferencesAndDeepLink.ts';
import type { PlayerDeepLinkDeps } from '../playerDeepLink.ts';
import type { WorkbenchThemeMode } from '../../shared/index.ts';

/** Lazy proxy around `lazyPreferencesAndDeepLink` keeping preferences off the eager boot bundle. */
export interface WorkbenchPreferencesProxy {
  readonly getSearchQuery: (path: string) => string | null;
  readonly syncDeepLink: (deps: Omit<PlayerDeepLinkDeps, 'search'>) => Promise<string>;
  readonly updateTheme: (theme: WorkbenchThemeMode) => void;
  readonly dispose: () => void;
}

/** Creates a lazy preferences proxy backed by a dynamic import of `lazyPreferencesAndDeepLink`. */
export const createWorkbenchPreferencesProxy = (
  store: ReactiveStore<ClientState>,
  loadModule: () => Promise<{ initLazyWorkbenchPreferences: (s: ReactiveStore<ClientState>) => LazyPreferencesHandle }> =
    () => import('./lazyPreferencesAndDeepLink.ts'),
): WorkbenchPreferencesProxy => {
  let handle: LazyPreferencesHandle | null = null;
  const ready = loadModule().then((m) => {
    handle = m.initLazyWorkbenchPreferences(store);
    return handle;
  });

  return {
    getSearchQuery: (path) => (handle ? handle.getSearchQuery(path) : null),
    syncDeepLink: async (deps) => {
      const resolved = handle ?? (await ready);
      const query = resolved.getSearchQuery(deps.path);
      await resolved.syncDeepLink(deps);
      return query;
    },
    updateTheme: (theme) => {
      if (handle) handle.updateTheme(theme);
      else void ready.then((resolved) => resolved.updateTheme(theme));
    },
    dispose: () => {
      handle?.dispose();
    },
  };
};
