import type { ClientState, ReactiveStore } from '@openwebclient/core';
import { bindAppPreferencesToStore, createAppPreferencesStore, type AppPreferencesStore } from '@openwebclient/app-kit/preferences';
import { needsPlaybackEngine } from '@openwebclient/app-kit/routing';
import { parseSearchQueryParam } from '@openwebclient/app-kit/routing/deep-link';
import { resolveWorkbenchRoute } from '../routes.ts';
import { syncPlayerDeepLink, type PlayerDeepLinkDeps } from '../playerDeepLink.ts';
import type { WorkbenchThemeMode } from '../../shared/index.ts';

/** Lazy-loaded preferences and deep-link restoration controller for the workbench shell. */
export interface LazyPreferencesHandle {
  readonly updateTheme: (theme: WorkbenchThemeMode) => void;
  readonly syncDeepLink: (deps: Omit<PlayerDeepLinkDeps, 'search'>) => Promise<void>;
  readonly getSearchQuery: (path: string) => string;
  readonly dispose: () => void;
}

/** Lazily initializes `AppPreferencesStore` and deep-link restoration helpers. */
export const initLazyWorkbenchPreferences = (store: ReactiveStore<ClientState>): LazyPreferencesHandle => {
  const prefs: AppPreferencesStore = createAppPreferencesStore();
  const stopBridge = bindAppPreferencesToStore(prefs, store);
  return {
    updateTheme: (theme) => { prefs.update({ theme }); },
    getSearchQuery: (path) => parseSearchQueryParam(path) || parseSearchQueryParam(window.location.search),
    syncDeepLink: async (deps) => {
      if (needsPlaybackEngine(resolveWorkbenchRoute(deps.path).matched.view)) {
        await syncPlayerDeepLink({ ...deps, search: window.location.search });
      }
    },
    dispose: stopBridge,
  };
};
