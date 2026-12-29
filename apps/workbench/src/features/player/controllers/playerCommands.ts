import type { LoadingState } from '@openwebclient/ui-player';
import type { PlaybackEngine, PlaybackState } from '#src/index.js';
import {
  selectPlayerState,
  selectPlayerUpNext,
  type WorkbenchPlayerActionDetail,
  type WorkbenchSampleItem,
} from '../../../shared/index.ts';

export type { WorkbenchPlayerActionDetail } from '../../../shared/index.ts';

/** Merges updated engine state without stomping live playhead position or adaptive stream tracks. */
export const mergeWorkbenchPlayerState = (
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
): PlaybackState & { loadingState?: LoadingState; autoplayBlocked?: boolean } => {
  if (!streamLoaded) return next;
  const keepStatus = current.status === 'paused' || current.status === 'buffering' || current.status === 'playing' || current.status === 'ended';
  return {
    ...next,
    ...(keepStatus ? { status: current.status } : {}),
    ...(current.loadingState ? { loadingState: current.loadingState } : {}),
    ...(typeof current.autoplayBlocked === 'boolean' ? { autoplayBlocked: current.autoplayBlocked } : {}),
    positionSec: current.positionSec,
    durationSec: current.durationSec > 0 ? current.durationSec : next.durationSec,
    audioTracks: current.audioTracks.length > 0 ? current.audioTracks : next.audioTracks,
    subtitleTracks: current.subtitleTracks.length > 0 ? current.subtitleTracks : next.subtitleTracks,
  };
};

/** Host callbacks that turn player `download` and `play-next` commands into real workbench outcomes. */
export interface WorkbenchPlayerActionOptions {
  resolveItem?: (id: string) => WorkbenchSampleItem | null;
  playNext?: (item: WorkbenchSampleItem) => Promise<void> | void;
  download?: (item: WorkbenchSampleItem) => Promise<void> | void;
  notify?: (message: string) => void;
}

export const dispatchWorkbenchPlayerAction = async (
  player: PlaybackEngine,
  detail: WorkbenchPlayerActionDetail | undefined,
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
  else if (cmd === 'set-subtitle' && detail.subtitleTrack) player.setSubtitleTrack(detail.subtitleTrack);
  else if (cmd === 'set-audio' && detail.audioTrack) player.setAudioTrack(detail.audioTrack);
  else if (cmd === 'set-rate' && detail.rate !== undefined) player.setPlaybackRate(detail.rate);
  else if (cmd === 'skip') player.skipActiveSegment();
};
