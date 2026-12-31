import { STORE_ACTIONS } from '@openwebclient/core';
import type { ResolvedPlaybackInfoLike } from '@openwebclient/app-kit/player';
import type { DeviceContext } from '@openwebclient/platform';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { PlaybackEngine } from '@openwebclient/media-core';
import { getEventDetailRecord, readRecordBoolean } from '@openwebclient/ui-kit/dom-utils';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import {
  parsePlayerActionDetail,
  selectPlayerUpNext,
  type DownloadItemSource,
  type PlayItemSource,
  type ActionFeedbackController,
  type ResolvePlaybackStreamOptions,
  type WorkbenchSampleItem,
} from '../../../shared/index.ts';
import { dispatchWorkbenchPlayerAction, type WorkbenchPlayerTrackDescriptor } from './playerCommands.ts';
import { renegotiatePlaybackTrack } from './trackRenegotiation.ts';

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
  readonly resolvePlaybackStream?: (
    item: WorkbenchSampleItem,
    options?: ResolvePlaybackStreamOptions,
  ) => Promise<ResolvedPlaybackInfoLike | null>;
  readonly getDeviceContext?: () => Pick<DeviceContext, 'playbackProfile'> | null;
  readonly eventBus?: EventBus;
}

/** Wires `<sbc-video-player>` action commands and ended-autoplay events in the workbench; returns a disposer. */
export const bindPlayerEvents = (deps: WorkbenchPlayerEventDeps): (() => void) => {
  const { feedback, store } = deps;
  const pushToast = (message: string): void => {
    store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message });
  };

  let audioDescriptors: ReadonlyArray<WorkbenchPlayerTrackDescriptor> = [];
  let subtitleDescriptors: ReadonlyArray<WorkbenchPlayerTrackDescriptor> = [];

  const unbindLoaded = deps.eventBus?.on<{ playbackInfo?: ResolvedPlaybackInfoLike | null }>('player:loaded', (ev) => {
    audioDescriptors = ev?.playbackInfo?.audioTrackDescriptors ?? [];
    subtitleDescriptors = ev?.playbackInfo?.subtitleTrackDescriptors ?? [];
  }) ?? null;

  const renegotiateTrack = (opts: Parameters<typeof renegotiatePlaybackTrack>[1]): Promise<void> =>
    renegotiatePlaybackTrack({
      getActivePlayingItem: deps.getActivePlayingItem,
      getPlayer: deps.getPlayer,
      getPlayerEl: deps.getPlayerEl,
      ...(deps.getDeviceContext ? { getDeviceContext: deps.getDeviceContext } : {}),
      ...(deps.eventBus ? { eventBus: deps.eventBus } : {}),
      ...(deps.resolvePlaybackStream ? { resolvePlaybackStream: deps.resolvePlaybackStream } : {}),
      onDescriptorsUpdated: (next) => {
        if (next.audio) audioDescriptors = next.audio;
        if (next.subtitle) subtitleDescriptors = next.subtitle;
      },
    }, opts);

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
          getAudioTrackDescriptors: () => audioDescriptors,
          getSubtitleTrackDescriptors: () => subtitleDescriptors,
          ...(deps.resolvePlaybackStream ? { renegotiateTrack } : {}),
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
    unbindLoaded?.();
    document.removeEventListener('sbc-player-action', onPlayerAction);
    document.removeEventListener('sbc-player-ended', onPlayerEnded);
  };
};
