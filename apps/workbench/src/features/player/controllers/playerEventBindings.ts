import { PLAYER_COMMAND, type ResolvedPlaybackInfoLike } from '@openwebclient/app-kit/player';
import { STORE_ACTIONS, type ClientState, type EventBus, type ReactiveStore } from '@openwebclient/core';
import type { PlaybackAudioTrackDescriptor, PlaybackSubtitleTrackDescriptor } from '@openwebclient/data-types/backend';
import { PLAYER_EVENT } from '@openwebclient/data-types/player';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { DeviceContext } from '@openwebclient/platform';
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
import { dispatchWorkbenchPlayerAction } from './playerCommands.ts';
import { loadWorkbenchJassubConstructor, resolveJassubAssetUrl } from './jassubLoader.ts';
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
  readonly resolvePlaybackStream?: (item: WorkbenchSampleItem, options?: ResolvePlaybackStreamOptions) => Promise<ResolvedPlaybackInfoLike | null>;
  readonly getDeviceContext?: () => Pick<DeviceContext, 'playbackProfile'> | null;
  readonly eventBus?: EventBus;
}

/** Wires `<sbc-video-player>` action commands and ended-autoplay events in the workbench; returns a disposer. */
export const bindPlayerEvents = (deps: WorkbenchPlayerEventDeps): (() => void) => {
  const { feedback, store } = deps;
  const pushToast = (message: string): void => {
    store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message });
  };

  let audioDescriptors: ReadonlyArray<PlaybackAudioTrackDescriptor> = [];
  let subtitleDescriptors: ReadonlyArray<PlaybackSubtitleTrackDescriptor> = [];

  const unbindLoaded = deps.eventBus?.on<{ playbackInfo?: ResolvedPlaybackInfoLike | null }>(PLAYER_EVENT.LOADED, (ev) => {
    audioDescriptors = ev?.playbackInfo?.audioTrackDescriptors ?? [];
    subtitleDescriptors = ev?.playbackInfo?.subtitleTrackDescriptors ?? [];
  }) ?? null;

  const loadSidecarSubtitle = async (desc: PlaybackSubtitleTrackDescriptor | null): Promise<void> => {
    const playerEl = deps.getPlayerEl();
    if (!playerEl) return;
    if (!desc) {
      if (typeof playerEl.loadSubtitleTrack === 'function') await playerEl.loadSubtitleTrack({});
      if ('_cues' in playerEl) playerEl._cues = [];
      if ('_assBridge' in playerEl && playerEl._assBridge) { playerEl._assBridge.destroy(); playerEl._assBridge = null; }
      if ('playerState' in playerEl && playerEl.playerState) playerEl.playerState = { ...playerEl.playerState, subtitleTrack: 'off' };
      return;
    }
    if (typeof playerEl.loadSubtitleTrack !== 'function') return;

    const isAss = desc.format === 'ass' || desc.codec?.toLowerCase() === 'ass' || desc.codec?.toLowerCase() === 'ssa';
    const subUrl = desc.url ?? desc.fallbackUrls?.[0] ?? null;
    await playerEl.loadSubtitleTrack({
      ...(isAss
        ? {
            assSubtitleUrl: subUrl,
            jassubWorkerUrl: resolveJassubAssetUrl('worker.js'),
            jassubWasmUrl: resolveJassubAssetUrl('jassub-worker.wasm'),
            jassubLoader: loadWorkbenchJassubConstructor,
          }
        : { subtitlesUrl: subUrl }),
      ...(desc.fallbackUrls ? { subtitleFallbackUrls: desc.fallbackUrls } : {}),
    });
  };

  const TRANSPORT_ONLY_COMMANDS = new Set<string>([PLAYER_COMMAND.SEEK_BACK, PLAYER_COMMAND.SEEK_FORWARD, PLAYER_COMMAND.SET_RATE, PLAYER_COMMAND.SKIP]);

  const onPlayerAction: EventListener = async (e) => {
    const detail = parsePlayerActionDetail(e);
    const command = detail?.command;
    const wasStreamLoaded = deps.getStreamLoaded();
    const active = deps.getActivePlayingItem() ?? deps.getActiveItems()[0];

    const playerEl = deps.getPlayerEl();
    const busyCommand = command === PLAYER_COMMAND.DOWNLOAD || command === PLAYER_COMMAND.PLAY_NEXT ? command : null;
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
          loadSidecarSubtitle,
          ...(deps.resolvePlaybackStream ? (() => {
            const resolveStream = deps.resolvePlaybackStream;
            return {
              renegotiateTrack: (opts: Parameters<typeof renegotiatePlaybackTrack>[1]) => renegotiatePlaybackTrack({
                getActivePlayingItem: deps.getActivePlayingItem, getPlayer: deps.getPlayer, getPlayerEl: deps.getPlayerEl,
                ...(deps.getDeviceContext ? { getDeviceContext: deps.getDeviceContext } : {}),
                ...(deps.eventBus ? { eventBus: deps.eventBus } : {}),
                resolvePlaybackStream: resolveStream,
                onDescriptorsUpdated: (next) => {
                  if (next.audio) audioDescriptors = next.audio;
                  if (next.subtitle) subtitleDescriptors = next.subtitle;
                },
              }, opts),
            };
          })() : {}),
        },
      );
    } finally {
      if (playerEl && busyCommand) playerEl.busyCommand = null;
      const skipShellRender =
        (command && TRANSPORT_ONLY_COMMANDS.has(command)) ||
        (command === PLAYER_COMMAND.TOGGLE_PLAY && wasStreamLoaded);
      if (!skipShellRender) deps.renderState();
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
