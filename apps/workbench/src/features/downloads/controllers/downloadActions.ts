import { STORE_ACTIONS } from '@openwebclient/core';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import type { DownloadEntry } from '@openwebclient/media-core';
import type { SbcContentDetails } from '@openwebclient/ui-catalog';
import type {
  DownloadItemSource,
  ActionFeedbackController,
  WorkbenchSampleItem,
} from '../../../shared/index.ts';
import type { WorkbenchDownloads } from '../state/downloads.ts';

/** Runtime dependencies for in-memory offline download queue actions. */
export interface DownloadActionDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly feedback: ActionFeedbackController;
  readonly detailsEl: SbcContentDetails | null;
  readonly renderState: () => void;
}

/** Download queue actions plus list reader used by the workbench downloads panel. */
export interface DownloadActions {
  downloadItem: (item: WorkbenchSampleItem, source?: DownloadItemSource) => Promise<void>;
  removeDownload: (itemId: string) => void;
  getDownloads: () => ReadonlyArray<DownloadEntry>;
}

/** Creates download and removal actions backed by the shared in-memory download manager. */
export const createDownloadActions = (deps: DownloadActionDeps): DownloadActions => {
  const { feedback, store, detailsEl } = deps;
  let downloads: WorkbenchDownloads | null = null;

  const ensureDownloads = async (): Promise<WorkbenchDownloads> => {
    if (!downloads) {
      const { createWorkbenchDownloads } = await import('../state/downloads.ts');
      downloads = createWorkbenchDownloads();
    }
    return downloads;
  };

  const pushToast = (message: string): void => {
    store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message });
  };

  const downloadItem = async (item: WorkbenchSampleItem, source: DownloadItemSource = 'details'): Promise<void> => {
    const key = `download:${item.id}`;
    if (!feedback.begin(key, `Queueing offline download: ${item.title}…`)) return;

    if (source === 'details' && detailsEl) detailsEl.busyAction = 'download';
    try {
      const mgr = await ensureDownloads();
      const existed = mgr.list().some((entry) => entry.id === item.id);
      const entry = await mgr.queue({ id: item.id, title: item.title });
      const message = existed ? `Updated offline download: ${entry.title}` : `Offline download ready: ${entry.title}`;
      feedback.settle(key, `${message} · ${mgr.list().length} saved`);
      pushToast(message);
    } catch (err) {
      const message = `Download failed: ${item.title}`;
      feedback.fail(key, message);
      pushToast(message);
    } finally {
      if (source === 'details' && detailsEl) detailsEl.busyAction = null;
      deps.renderState();
    }
  };

  const removeDownload = (itemId: string): void => {
    const removal = downloads ? downloads.remove(itemId) : { removed: false, title: null };
    const message = removal.removed
      ? `Removed download: ${removal.title ?? itemId}`
      : `No download found for: ${itemId}`;
    feedback.announce(message, removal.removed ? 'settled' : 'error');
    pushToast(message);
    deps.renderState();
  };

  return {
    downloadItem,
    removeDownload,
    getDownloads: () => (downloads ? downloads.list() : []),
  };
};
