import { mergePlayerViewState, PLAYER_COMMAND } from '@openwebclient/app-kit/player';
import {
  TRACK_SWITCH_MODE,
  type PlaybackAudioTrackDescriptor,
  type PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';
import type { LoadingState } from '@openwebclient/ui-player';
import type { PlaybackEngine, PlaybackState } from '@openwebclient/media-core';
import {
  selectPlayerState,
  selectPlayerUpNext,
  type PlayerActionDetail,
  type WorkbenchSampleItem,
} from '../../../shared/index.ts';

export type { PlayerActionDetail } from '../../../shared/index.ts';

/** Merges updated engine state without stomping live playhead position or adaptive stream tracks. */
export const mergeWorkbenchPlayerState: (
  next: PlaybackState,
  current: {
    positionSec: number;
    durationSec: number;
    audioTracks: string[];
    subtitleTracks: string[];
    status?: string;
    loadingState?: LoadingState;
    autoplayBlocked?: boolean;
  },
  streamLoaded: boolean,
) => PlaybackState & { loadingState?: LoadingState; autoplayBlocked?: boolean } = mergePlayerViewState;

/** Track re-negotiation parameters using opaque L0 track identifiers. */
export interface RenegotiateTrackOptions {
  readonly audioTrackId?: string;
  readonly subtitleTrackId?: string | null;
  readonly audioTrack?: string;
  readonly subtitleTrack?: string;
}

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

const resolveActiveAudioId = (options: WorkbenchPlayerActionOptions, activeLabel: string | undefined): string | undefined =>
  activeLabel ? options.getAudioTrackDescriptors?.().find((t) => t.label === activeLabel)?.id : undefined;

const resolveActiveSubtitleId = (options: WorkbenchPlayerActionOptions, activeLabel: string | undefined): string | null | undefined => {
  if (!activeLabel || activeLabel === 'off') return null;
  return options.getSubtitleTrackDescriptors?.().find((t) => t.label === activeLabel)?.id;
};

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

  if (cmd === PLAYER_COMMAND.SEEK_BACK) player.seek(cur.positionSec - 10);
  else if (cmd === PLAYER_COMMAND.SEEK_FORWARD) player.seek(cur.positionSec + 10);
  else if (cmd === PLAYER_COMMAND.SET_SUBTITLE && detail.subtitleTrack) {
    player.setSubtitleTrack(detail.subtitleTrack);
    const subDescriptors = options.getSubtitleTrackDescriptors?.() ?? [];
    const hadBurnedIn = subDescriptors.some((t) => t.burnedIn);
    const activeAudioId = resolveActiveAudioId(options, cur.audioTrack);

    if (detail.subtitleTrack === 'off') {
      await options.loadSidecarSubtitle?.(null);
      if (hadBurnedIn && options.renegotiateTrack) {
        await options.renegotiateTrack({
          ...(activeAudioId !== undefined ? { audioTrackId: activeAudioId } : {}),
          subtitleTrackId: null,
          subtitleTrack: 'off',
        });
      }
      return;
    }

    const chosen = subDescriptors.find((t) => t.label === detail.subtitleTrack);
    if ((chosen?.switchMode === TRACK_SWITCH_MODE.SERVER_RENEGOTIATE || hadBurnedIn) && options.renegotiateTrack) {
      await options.renegotiateTrack({
        ...(activeAudioId !== undefined ? { audioTrackId: activeAudioId } : {}),
        subtitleTrackId: chosen?.id ?? null,
        subtitleTrack: detail.subtitleTrack,
      });
    } else if (chosen) {
      await options.loadSidecarSubtitle?.(chosen);
    }
  } else if (cmd === PLAYER_COMMAND.SET_AUDIO && detail.audioTrack) {
    player.setAudioTrack(detail.audioTrack);
    const chosen = (options.getAudioTrackDescriptors?.() ?? []).find((t) => t.label === detail.audioTrack);

    if (chosen?.switchMode === TRACK_SWITCH_MODE.SERVER_RENEGOTIATE && options.renegotiateTrack) {
      const activeSubId = resolveActiveSubtitleId(options, cur.subtitleTrack);
      await options.renegotiateTrack({
        audioTrackId: chosen.id,
        ...(activeSubId !== undefined ? { subtitleTrackId: activeSubId } : {}),
        audioTrack: detail.audioTrack,
      });
    }
  } else if (cmd === PLAYER_COMMAND.SET_RATE && detail.rate !== undefined) player.setPlaybackRate(detail.rate);
  else if (cmd === PLAYER_COMMAND.SKIP) player.skipActiveSegment();
};
