import {
  createUniversalTrackCoordinator,
  mergePlayerViewState,
  PLAYER_COMMAND,
  type RenegotiateTrackOptions,
} from '@openwebclient/app-kit/player';
import type {
  PlaybackAudioTrackDescriptor,
  PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';
import type { PlaybackStatus } from '@openwebclient/data-types/player';
import type { LoadingState } from '@openwebclient/ui-player';
import type { PlaybackEngine, PlaybackState } from '@openwebclient/media-core';
import {
  selectPlayerState,
  selectPlayerUpNext,
  type PlayerActionDetail,
  type WorkbenchSampleItem,
} from '../../../shared/index.ts';

export type { PlayerActionDetail } from '../../../shared/index.ts';
export type { RenegotiateTrackOptions } from '@openwebclient/app-kit/player';

/** Merges updated engine state without stomping live playhead position or adaptive stream tracks. */
export const mergeWorkbenchPlayerState: (
  next: PlaybackState,
  current: {
    positionSec: number;
    durationSec: number;
    audioTracks: string[];
    subtitleTracks: string[];
    status?: PlaybackStatus;
    loadingState?: LoadingState;
    autoplayBlocked?: boolean;
  },
  streamLoaded: boolean,
) => PlaybackState & { loadingState?: LoadingState; autoplayBlocked?: boolean } = mergePlayerViewState;

/** Host callbacks that turn player `download`, `play-next`, and track-switch commands into real workbench outcomes. */
export interface WorkbenchPlayerActionOptions {
  resolveItem?: (id: string) => WorkbenchSampleItem | null;
  playNext?: (item: WorkbenchSampleItem) => Promise<void> | void;
  download?: (item: WorkbenchSampleItem) => Promise<void> | void;
  notify?: (message: string) => void;
  getAudioTrackDescriptors?: () => ReadonlyArray<PlaybackAudioTrackDescriptor>;
  getSubtitleTrackDescriptors?: () => ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
  loadSidecarSubtitle?: (descriptor: PlaybackSubtitleTrackDescriptor | null) => Promise<void>;
  renegotiateTrack?: (opts: RenegotiateTrackOptions) => Promise<void>;
}

/** Dispatches `<sbc-video-player>` transport, download, play-next, and L0 track-switch commands. */
export const dispatchWorkbenchPlayerAction = async (
  player: PlaybackEngine,
  detail: PlayerActionDetail | undefined,
  isStreamLoaded: () => boolean,
  startDemoStream: (subtitleLine: string) => Promise<void>,
  options: WorkbenchPlayerActionOptions = {},
): Promise<void> => {
  const cmd = detail?.command;
  if (!cmd) return;
  const cur = selectPlayerState(player);

  if (cmd === PLAYER_COMMAND.TOGGLE_PLAY) {
    if (!isStreamLoaded()) await startDemoStream('OpenClient Workbench — Live Shaka Player Stream');
    else if (cur.status === 'playing') player.pause();
    else player.play();
    return;
  }

  if (cmd === PLAYER_COMMAND.DOWNLOAD) {
    const item = cur.item?.id && options.resolveItem ? options.resolveItem(cur.item.id) : null;
    if (!item) { options.notify?.('No active title to download.'); return; }
    if (!options.download) { options.notify?.('Offline downloads are not supported in this host.'); return; }
    await options.download(item);
    return;
  }

  if (cmd === PLAYER_COMMAND.PLAY_NEXT) {
    const upNext = selectPlayerUpNext(player);
    if (!upNext) { options.notify?.('No next item is queued.'); return; }
    if (!options.playNext) { options.notify?.('Play Next is not supported in this host.'); return; }
    await options.playNext(upNext);
    return;
  }

  if (cmd === PLAYER_COMMAND.SEEK_BACK) { player.seek(cur.positionSec - 10); return; }
  if (cmd === PLAYER_COMMAND.SEEK_FORWARD) { player.seek(cur.positionSec + 10); return; }
  if (cmd === PLAYER_COMMAND.SET_RATE && detail.rate !== undefined) { player.setPlaybackRate(detail.rate); return; }
  if (cmd === PLAYER_COMMAND.SKIP) { player.skipActiveSegment(); return; }

  if ((cmd === PLAYER_COMMAND.SET_SUBTITLE && detail.subtitleTrack) || (cmd === PLAYER_COMMAND.SET_AUDIO && detail.audioTrack)) {
    const coordinator = createUniversalTrackCoordinator({
      getPlayer: () => player,
      ...(options.getAudioTrackDescriptors ? { initialAudioDescriptors: options.getAudioTrackDescriptors() } : {}),
      ...(options.getSubtitleTrackDescriptors ? { initialSubtitleDescriptors: options.getSubtitleTrackDescriptors() } : {}),
      ...(options.loadSidecarSubtitle ? { loadSidecarSubtitle: options.loadSidecarSubtitle } : {}),
      ...(options.renegotiateTrack ? { renegotiateTrack: options.renegotiateTrack } : {}),
    });
    if (cmd === PLAYER_COMMAND.SET_SUBTITLE && detail.subtitleTrack) {
      await coordinator.switchSubtitleTrack(detail.subtitleTrack);
    } else if (cmd === PLAYER_COMMAND.SET_AUDIO && detail.audioTrack) {
      await coordinator.switchAudioTrack(detail.audioTrack);
    }
  }
};
