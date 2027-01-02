import { STORE_ACTIONS } from '@openwebclient/core';
import type { AuthenticatedServerPayload } from '@openwebclient/app-kit/servers';
import type { ClientRouter, ClientState, ReactiveStore } from '@openwebclient/core';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { WorkbenchBackendSnapshot, WorkbenchSampleItem } from '../../shared/index.ts';
import { persistJellyfinSession } from './workbenchSessionRestore.ts';

const resolvePostAuthNextPath = (
  current: { readonly path: string; readonly query?: Readonly<Record<string, string>> },
): string => {
  const fromQuery = current.query?.['next']?.trim() ?? '';
  const qIdx = current.path.indexOf('?');
  const fromPath = qIdx >= 0 ? (new URLSearchParams(current.path.slice(qIdx + 1)).get('next')?.trim() ?? '') : '';
  const fromLoc = typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('next')?.trim() ?? '') : '';
  const next = fromQuery || fromPath || fromLoc;
  return next.startsWith('/') && !next.startsWith('//') ? next : '/';
};

/** Dependencies for the cached Workbench `<sbc-server-switcher>` bridge & post-auth hydration. */
export interface WorkbenchServerSwitcherBridgeDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly router: ClientRouter;
  readonly getPlayer: () => PlaybackEngine;
  readonly applyBackendFlavor: (flavor: string, persist?: boolean) => Promise<void>;
  readonly onSummaryChange: (summary: string) => void;
  readonly setActiveBackend: (backend: WorkbenchBackendSnapshot) => void;
  readonly setActiveItems: (items: ReadonlyArray<WorkbenchSampleItem>) => void;
  readonly setActivePlayingItem: (item: WorkbenchSampleItem | null) => void;
  readonly renderState: () => void;
}

/** Creates a post-auth hydration handler that loads live Jellyfin snapshot and navigates home. */
export const createJellyfinAuthHydrator = (
  deps: WorkbenchServerSwitcherBridgeDeps,
): ((payload: AuthenticatedServerPayload) => Promise<void>) =>
  async (payload: AuthenticatedServerPayload): Promise<void> => {
    try {
      const { formatMixedContentGuidance, loadLiveJellyfinSnapshot } = await import('../../features/catalog/index.ts');
      const snapshot = await loadLiveJellyfinSnapshot({
        serverUrl: payload.serverUrl,
        serverName: payload.serverName,
        user: payload.user,
        accessToken: payload.accessToken,
      });

      deps.setActiveBackend(snapshot);
      deps.setActiveItems(snapshot.items);
      const first = snapshot.heroItem ?? snapshot.items[0] ?? null;
      deps.setActivePlayingItem(first);
      if (first && !snapshot.mixedContentOrigin) {
        const nextUp = (await snapshot.resolveNextEpisode?.(first).catch(() => null)) ?? snapshot.items[1] ?? null;
        deps.getPlayer().load(first, { upNextItem: nextUp });
      }

      deps.onSummaryChange(snapshot.label);
      deps.store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, {
        message: snapshot.mixedContentOrigin
          ? formatMixedContentGuidance(snapshot.mixedContentOrigin)
          : `Connected to ${snapshot.label} (${snapshot.items.length} items loaded).`,
      });
      const nextPath = resolvePostAuthNextPath(deps.router.getCurrent());
      persistJellyfinSession(payload);
      deps.renderState();
      deps.router.navigate(nextPath);
    } catch (err) {
      const detail = err instanceof Error && err.message ? err.message : 'Failed to load live Jellyfin catalog.';
      deps.store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message: `Jellyfin catalog error: ${detail}` });
      throw err;
    }
  };

/** Creates a session-cached server switcher renderer that hydrates live Jellyfin data and navigates home on sign-in. */
export const createWorkbenchServerSwitcherBridge = (
  deps: WorkbenchServerSwitcherBridgeDeps,
): ((host: HTMLElement) => void) => {
  const handleJellyfinAuthenticated = createJellyfinAuthHydrator(deps);

  let cachedRenderer: ((host: HTMLElement) => void) | null = null;
  let rendererPromise: Promise<(host: HTMLElement) => void> | null = null;

  return (host: HTMLElement): void => {
    if (cachedRenderer) {
      cachedRenderer(host);
      return;
    }

    rendererPromise ??= import('./lazyServerSwitcher.ts').then(({ createLazyServerSwitcher }) => {
      cachedRenderer = createLazyServerSwitcher({
        store: deps.store,
        applyBackendFlavor: deps.applyBackendFlavor,
        onSummaryChange: deps.onSummaryChange,
        onAuthenticated: handleJellyfinAuthenticated,
        renderState: deps.renderState,
      });
      return cachedRenderer;
    });

    void rendererPromise.then((render) => render(host));
  };
};
