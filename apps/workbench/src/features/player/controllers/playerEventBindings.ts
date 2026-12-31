import { STORE_ACTIONS } from '@openwebclient/core';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import type { PlaybackEngine } from '@openwebclient/media-core';
import { getEventDetailRecord, readRecordBoolean } from '@openwebclient/ui-kit/dom-utils';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import {
  parsePlayerActionDetail,
  selectPlayerUpNext,
  type DownloadItemSource,
  type PlayItemSource,
  type ActionFeedbackController,
  type WorkbenchSampleItem,
} from '../../../shared/index.ts';
import { dispatchWorkbenchPlayerAction } from './playerCommands.ts';

/** Dependencies injected into the player CustomEvent bindings. */
export interface WorkbenchPlayerEventDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly feedback: ActionFeedbackController;
  readonly getPlayer: () => PlaybackEngine;
  readonly getPlayerEl: () => SbcVideoPlayer | null;
  readonly getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  readonly getActivePlayingItem: () => WorkbenchSampleItem | null;
  readonly getStreamLoaded: () => boolean;
  readonly playItem: (item: WorkbenchSampleItem, source?: PlayItemSource) => Promise<void>;
  readonly downloadItem: (item: WorkbenchSampleItem, source?: DownloadItemSource) => Promise<void>;
  readonly renderState: () => void;
}

/** Wires `<sbc-video-player>` action commands and ended-autoplay events in the workbench; returns a disposer. */
export const bindPlayerEvents = (deps: WorkbenchPlayerEventDeps): (() => void) => {
  const { feedback, store } = deps;
  const pushToast = (message: string): void => {
    store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message });
  };

  const onPlayerAction: EventListener = async (e) => {
    const detail = parsePlayerActionDetail(e);
    const command = detail?.command;
    const active = deps.getActivePlayingItem() ?? deps.getActiveItems()[0];
    const playerEl = deps.getPlayerEl();
    const busyCommand = command === 'download' || command === 'play-next' ? command : null;
    if (playerEl && busyCommand) playerEl.busyCommand = busyCommand;

    try {
      await dispatchWorkbenchPlayerAction(
        deps.getPlayer(),
        detail,
        deps.getStreamLoaded,
        async () => { if (active) await deps.playItem(active, 'player'); },
        {
          resolveItem: (id) => deps.getActiveItems().find((entry) => entry.id === id) ?? null,
          playNext: async (upNext) => { await deps.playItem(upNext, 'player'); },
          download: async (item) => { await deps.downloadItem(item, 'player'); },
          notify: (message) => { feedback.announce(message, 'error'); pushToast(message); },
        },
      );
    } finally {
      if (playerEl && busyCommand) playerEl.busyCommand = null;
      deps.renderState();
    }
  };

  const onPlayerEnded: EventListener = async (e) => {
    const detail = getEventDetailRecord(e);
    if (!readRecordBoolean(detail, 'autoplayNext') || readRecordBoolean(detail, 'isLive')) return;

    const upNext = selectPlayerUpNext(deps.getPlayer());
    if (upNext) await deps.playItem(upNext, 'player');
  };

  document.addEventListener('sbc-player-action', onPlayerAction);
  document.addEventListener('sbc-player-ended', onPlayerEnded);
  return () => {
    document.removeEventListener('sbc-player-action', onPlayerAction);
    document.removeEventListener('sbc-player-ended', onPlayerEnded);
  };
};
