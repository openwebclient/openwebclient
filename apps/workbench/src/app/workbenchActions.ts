import type { ClientRouter, ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { PlaybackActionPlayOptions } from '@openwebclient/app-kit/player';
import type { DeviceContext } from '@openwebclient/platform';
import type { DownloadEntry, PlaybackEngine } from '@openwebclient/media-core';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { createBackendActions, createSeasonActions } from '../features/catalog/index.ts';
import { createDownloadActions } from '../features/downloads/index.ts';
import { createPlayItem, type WorkbenchActionElements } from '../features/player/index.ts';
import type {
  DownloadItemSource,
  PlayItemSource,
  ActionFeedbackController,
  WorkbenchBackendSnapshot,
  WorkbenchSampleItem,
} from '../shared/index.ts';

/** Runtime dependencies injected into the workbench action coordinator. */
export interface WorkbenchActionDeps {
  readonly router: ClientRouter;
  readonly store: ReactiveStore<ClientState>;
  readonly eventBus: EventBus;
  readonly feedback: ActionFeedbackController;
  readonly els: WorkbenchActionElements;
  readonly getDeviceContext: () => DeviceContext;
  readonly getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  readonly getActiveBackend?: () => WorkbenchBackendSnapshot | null;
  readonly setActiveItems: (items: ReadonlyArray<WorkbenchSampleItem>) => void;
  readonly setActiveBackend: (backend: WorkbenchBackendSnapshot) => void;
  readonly setActivePlayingItem: (item: WorkbenchSampleItem | null) => void;
  readonly getPlayer: () => PlaybackEngine;
  readonly setStreamLoaded: (loaded: boolean) => void;
  readonly ensurePlayerMounted: () => SbcVideoPlayer | null;
  readonly renderState: () => void;
  readonly syncDevTools: () => void;
}

/** Playback, download, season, and backend actions coordinated with pending + settled feedback. */
export interface WorkbenchActions {
  playItem: (item: WorkbenchSampleItem, source?: PlayItemSource, options?: PlaybackActionPlayOptions) => Promise<void>;
  downloadItem: (item: WorkbenchSampleItem, source?: DownloadItemSource) => Promise<void>;
  removeDownload: (itemId: string) => void;
  selectSeason: (itemId: string, seasonId: string) => void;
  applyBackendFlavor: (flavor: string, announce?: boolean) => Promise<void>;
  getDownloads: () => ReadonlyArray<DownloadEntry>;
  getActiveSeasonId: (itemId: string) => string | undefined;
  getPendingBackendFlavor: () => string | null;
}

/** Creates the workbench action coordinator by composing focused feature action modules. */
export const createWorkbenchActions = (deps: WorkbenchActionDeps): WorkbenchActions => {
  const { router, store, eventBus, feedback, els } = deps;
  const seasons = createSeasonActions({
    router, feedback, detailsEl: els.detailsEl, libraryDetailsEl: els.libraryDetailsEl,
    getActiveItems: deps.getActiveItems,
  });

  const downloads = createDownloadActions({
    store, feedback, detailsEl: els.detailsEl, renderState: deps.renderState,
  });

  const backend = createBackendActions({
    store, feedback,
    setActiveBackend: deps.setActiveBackend,
    setActiveItems: deps.setActiveItems,
    setActivePlayingItem: deps.setActivePlayingItem,
    getPlayer: deps.getPlayer,
    clearSeasons: seasons.clearSeasons,
    renderState: deps.renderState,
    syncDevTools: deps.syncDevTools,
  });

  const playItem = createPlayItem({
    router, store, eventBus, feedback, els,
    getDeviceContext: deps.getDeviceContext,
    getActiveItems: deps.getActiveItems,
    ...(deps.getActiveBackend ? { getActiveBackend: deps.getActiveBackend } : {}),
    setActivePlayingItem: deps.setActivePlayingItem,
    getPlayer: deps.getPlayer,
    setStreamLoaded: deps.setStreamLoaded,
    ensurePlayerMounted: deps.ensurePlayerMounted,
    renderState: deps.renderState,
  });

  return {
    playItem,
    downloadItem: downloads.downloadItem,
    removeDownload: downloads.removeDownload,
    selectSeason: seasons.selectSeason,
    applyBackendFlavor: backend.applyBackendFlavor,
    getDownloads: downloads.getDownloads,
    getActiveSeasonId: seasons.getActiveSeasonId,
    getPendingBackendFlavor: backend.getPendingBackendFlavor,
  };
};
