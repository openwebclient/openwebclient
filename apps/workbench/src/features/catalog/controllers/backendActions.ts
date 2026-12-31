import { STORE_ACTIONS } from '@openwebclient/core';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { ActionFeedbackController, WorkbenchBackendSnapshot, WorkbenchSampleItem } from '../../../shared/index.ts';

/** Runtime dependencies for switching the active workbench backend flavor. */
export interface BackendActionDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly feedback: ActionFeedbackController;
  readonly setActiveBackend: (backend: WorkbenchBackendSnapshot) => void;
  readonly setActiveItems: (items: ReadonlyArray<WorkbenchSampleItem>) => void;
  readonly setActivePlayingItem: (item: WorkbenchSampleItem | null) => void;
  readonly getPlayer: () => PlaybackEngine;
  readonly clearSeasons: () => void;
  readonly renderState: () => void;
  readonly syncDevTools: () => void;
}

/** Backend switch action plus pending-flavor reader surfaced to DevTools. */
export interface BackendActions {
  applyBackendFlavor: (flavor: string, announce?: boolean) => Promise<void>;
  getPendingBackendFlavor: () => string | null;
}

/** Creates the backend-flavor switcher with visible pending state, guard, and settled feedback. */
export const createBackendActions = (deps: BackendActionDeps): BackendActions => {
  const { feedback, store } = deps;
  let pendingBackendFlavor: string | null = null;

  const applyBackendFlavor = async (flavor: string, announce = false): Promise<void> => {
    const pendingKey = 'backend';
    const flavorLabel = flavor === 'ott' ? 'Streaming OTT' : 'Jellyfin Server';

    if (announce) {
      if (!feedback.begin(pendingKey, `Switching source: ${flavorLabel}…`)) return;

      pendingBackendFlavor = flavor;
      deps.syncDevTools();
    }
    try {
      const { loadWorkbenchBackendSnapshot } = await import('../api/backendBridge.ts');
      const snapshot = await loadWorkbenchBackendSnapshot(flavor);
      deps.setActiveBackend(snapshot);
      deps.setActiveItems(snapshot.items);

      deps.clearSeasons();

      const first = snapshot.items[0];
      if (first) {
        deps.setActivePlayingItem(first);
        deps.getPlayer().load(first, { upNextItem: snapshot.items[1] ?? null });
      }

      const message = `Switched source: ${snapshot.label}`;
      if (announce) feedback.settle(pendingKey, message);
      if (announce) store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message });

      deps.renderState();
    } catch (err) {
      const message = `Could not switch source: ${flavorLabel}`;
      if (announce) feedback.fail(pendingKey, message);

      store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message });
    } finally {
      if (announce) {
        pendingBackendFlavor = null;
        deps.syncDevTools();
        deps.renderState();
      }
    }
  };

  return {
    applyBackendFlavor,
    getPendingBackendFlavor: () => pendingBackendFlavor,
  };
};
