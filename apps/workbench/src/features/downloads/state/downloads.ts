import {
  createDownloadManager,
  type DownloadBackendLike,
  type DownloadEntry,
} from '@openwebclient/media-core';

/** Result of removing an offline download, preserving the title for settled feedback. */
export interface WorkbenchDownloadRemoval {
  readonly removed: boolean;
  readonly title: string | null;
}

/** In-memory offline download queue backing the workbench downloads panel. */
export interface WorkbenchDownloads {
  list(): ReadonlyArray<DownloadEntry>;
  queue(item: { id: string; title: string }): Promise<DownloadEntry>;
  remove(itemId: string): WorkbenchDownloadRemoval;
}

const WORKBENCH_DOWNLOAD_BACKEND: DownloadBackendLike = {
  id: 'openclient-workbench-memory',
  capabilities: { offlineDownloads: true },
  downloads: {
    async requestOfflineEntitlement(itemId: string) {
      return {
        downloadUrl: `memory://offline/${encodeURIComponent(itemId)}.mp4`,
        expiresInHours: 72,
      };
    },
  },
};

/** Creates the workbench's in-memory downloads list backed by the shared download manager. */
export const createWorkbenchDownloads = (): WorkbenchDownloads => {
  const manager = createDownloadManager({ backend: WORKBENCH_DOWNLOAD_BACKEND });
  return {
    list: () => manager.list(),
    queue: (item) => manager.queueDownload(item),
    remove: (itemId) => {
      const title = manager.list().find((entry) => entry.id === itemId)?.title ?? null;
      return { removed: manager.removeDownload(itemId), title };
    },
  };
};
