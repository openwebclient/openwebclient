import type { ClientState, DownloadEntry, ReactiveStore, SbcContentDetails } from '#src/index.js';
import type { DownloadItemSource, WorkbenchActionFeedback } from './actionFeedback.ts';
import { createWorkbenchDownloads, type WorkbenchDownloads } from './downloads.ts';
import type { WorkbenchSampleItem } from '../sampleItems.ts';

/** Runtime dependencies for in-memory offline download queue actions. */
export interface DownloadActionDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly feedback: WorkbenchActionFeedback;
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
export function createDownloadActions(deps: DownloadActionDeps): DownloadActions {
  const { feedback, store, detailsEl } = deps;
  const downloads: WorkbenchDownloads = createWorkbenchDownloads();
  const pushToast = (message: string): void => {
    store.dispatch('NOTIFICATION/PUSH', { message });
  };

  async function downloadItem(item: WorkbenchSampleItem, source: DownloadItemSource = 'details'): Promise<void> {
    const key = `download:${item.id}`;
    if (!feedback.begin(key, `Queueing offline download: ${item.title}…`)) return;

    if (source === 'details' && detailsEl) detailsEl.busyAction = 'download';
    try {
      const existed = downloads.list().some((entry) => entry.id === item.id);
      const entry = await downloads.queue({ id: item.id, title: item.title });
      const message = existed ? `Updated offline download: ${entry.title}` : `Offline download ready: ${entry.title}`;
      feedback.settle(key, `${message} · ${downloads.list().length} saved`);
      pushToast(message);
    } catch (err) {
      const message = `Download failed: ${item.title}`;
      feedback.fail(key, message);
      pushToast(message);
    } finally {
      if (source === 'details' && detailsEl) detailsEl.busyAction = null;
      deps.renderState();
    }
  }

  function removeDownload(itemId: string): void {
    const removal = downloads.remove(itemId);
    const message = removal.removed
      ? `Removed download: ${removal.title ?? itemId}`
      : `No download found for: ${itemId}`;
    feedback.announce(message, removal.removed ? 'settled' : 'error');
    pushToast(message);
    deps.renderState();
  }

  return {
    downloadItem,
    removeDownload,
    getDownloads: () => downloads.list(),
  };
}
