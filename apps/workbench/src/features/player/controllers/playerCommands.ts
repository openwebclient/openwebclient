import { mergePlayerViewState } from '@openwebclient/app-kit/player';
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

/** Track descriptor metadata used to decide in-band/sidecar vs. server-renegotiate switching. */
export interface WorkbenchPlayerTrackDescriptor {
  readonly index: number;
  readonly label: string;
  readonly switchMode?: 'in-band' | 'sidecar' | 'server-renegotiate';
  readonly burnedIn?: boolean;
}

/** Track re-negotiation parameters passed to `renegotiateTrack`. */
export interface RenegotiateTrackOptions {
  readonly audioStreamIndex?: number;
  readonly subtitleStreamIndex?: number;
  readonly audioTrack?: string;
  readonly subtitleTrack?: string;
}

/** Host callbacks that turn player `download`, `play-next`, and track-switch commands into real workbench outcomes. */
export interface WorkbenchPlayerActionOptions {
  resolveItem?: (id: string) => WorkbenchSampleItem | null;
  playNext?: (item: WorkbenchSampleItem) => Promise<void> | void;
  download?: (item: WorkbenchSampleItem) => Promise<void> | void;
  notify?: (message: string) => void;
  getAudioTrackDescriptors?: () => ReadonlyArray<WorkbenchPlayerTrackDescriptor>;
  getSubtitleTrackDescriptors?: () => ReadonlyArray<WorkbenchPlayerTrackDescriptor>;
  renegotiateTrack?: (opts: RenegotiateTrackOptions) => Promise<void>;
}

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

  if (cmd === 'toggle-play') {
    if (!isStreamLoaded()) await startDemoStream('OpenClient Workbench — Live Shaka Player Stream');
    else if (cur.status === 'playing') player.pause();
    else player.play();
    return;
  }

  if (cmd === 'download') {
    const currentId = cur.item?.id;
    const item = currentId && options.resolveItem ? options.resolveItem(currentId) : null;
    if (!item) {
      options.notify?.('No active title to download.');
      return;
    }
    if (!options.download) {
      options.notify?.('Offline downloads are not supported in this host.');
      return;
    }

    await options.download(item);
    return;
  }

  if (cmd === 'play-next') {
    const upNext = selectPlayerUpNext(player);
    if (!upNext) {
      options.notify?.('No next item is queued.');
      return;
    }
    if (!options.playNext) {
      options.notify?.('Play Next is not supported in this host.');
      return;
    }

    await options.playNext(upNext);
    return;
  }

  if (cmd === 'seek-back') player.seek(cur.positionSec - 10);
  else if (cmd === 'seek-forward') player.seek(cur.positionSec + 10);
  else if (cmd === 'set-subtitle' && detail.subtitleTrack) {
    player.setSubtitleTrack(detail.subtitleTrack);
    const subDescriptors = options.getSubtitleTrackDescriptors?.() ?? [];
    const hadBurnedIn = subDescriptors.some((t) => t.burnedIn);

    if (detail.subtitleTrack === 'off') {
      if (hadBurnedIn && options.renegotiateTrack) {
        await options.renegotiateTrack({ subtitleStreamIndex: -1, subtitleTrack: 'off' });
      }
      return;
    }

    const chosen = subDescriptors.find((t) => t.label === detail.subtitleTrack);
    if ((chosen?.switchMode === 'server-renegotiate' || hadBurnedIn) && options.renegotiateTrack) {
      await options.renegotiateTrack({
        subtitleStreamIndex: chosen?.index ?? -1,
        subtitleTrack: detail.subtitleTrack,
      });
    }
  } else if (cmd === 'set-audio' && detail.audioTrack) {
    player.setAudioTrack(detail.audioTrack);
    const audioDescriptors = options.getAudioTrackDescriptors?.() ?? [];
    const chosen = audioDescriptors.find((t) => t.label === detail.audioTrack);

    if (chosen?.switchMode === 'server-renegotiate' && options.renegotiateTrack) {
      const subDescriptors = options.getSubtitleTrackDescriptors?.() ?? [];
      const activeSub = cur.subtitleTrack && cur.subtitleTrack !== 'off'
        ? subDescriptors.find((t) => t.label === cur.subtitleTrack)
        : null;

      await options.renegotiateTrack({
        audioStreamIndex: chosen.index,
        ...(cur.subtitleTrack === 'off' ? { subtitleStreamIndex: -1 } : activeSub ? { subtitleStreamIndex: activeSub.index } : {}),
        audioTrack: detail.audioTrack,
      });
    }
  } else if (cmd === 'set-rate' && detail.rate !== undefined) player.setPlaybackRate(detail.rate);
  else if (cmd === 'skip') player.skipActiveSegment();
};
