import type { PlaybackEngine, PlaybackState } from '../src/index.ts';
import { selectPlayerState } from './selectors/storeSelectors.ts';

/** Merges updated engine state without stomping live playhead position or adaptive stream tracks. */
export function mergeWorkbenchPlayerState(
  next: PlaybackState,
  current: { positionSec: number; durationSec: number; audioTracks: string[]; subtitleTracks: string[] },
  streamLoaded: boolean,
): PlaybackState {
  if (!streamLoaded) return next;
  return {
    ...next,
    positionSec: current.positionSec,
    durationSec: current.durationSec > 0 ? current.durationSec : next.durationSec,
    audioTracks: current.audioTracks.length > 0 ? current.audioTracks : next.audioTracks,
    subtitleTracks: current.subtitleTracks.length > 0 ? current.subtitleTracks : next.subtitleTracks,
  };
}

/** Command payload emitted by `sbc-video-player` transport controls in the workbench. */
export interface WorkbenchPlayerActionDetail {
  command?: string;
  subtitleTrack?: string;
  audioTrack?: string;
  rate?: number;
}

export async function dispatchWorkbenchPlayerAction(
  player: PlaybackEngine,
  detail: WorkbenchPlayerActionDetail | undefined,
  isStreamLoaded: () => boolean,
  startDemoStream: (subtitleLine: string) => Promise<void>,
): Promise<void> {
  const cmd = detail?.command;
  if (!cmd) return;

  const cur = selectPlayerState(player);

  if (cmd === 'toggle-play') {
    if (!isStreamLoaded()) await startDemoStream('OpenClient Workbench — Live Shaka Player Stream');
    else if (cur.status === 'playing') player.pause();
    else player.play();
    return;
  }

  if (cmd === 'seek-back') player.seek(cur.positionSec - 10);
  else if (cmd === 'seek-forward') player.seek(cur.positionSec + 10);
  else if (cmd === 'set-subtitle' && detail.subtitleTrack) player.setSubtitleTrack(detail.subtitleTrack);
  else if (cmd === 'set-audio' && detail.audioTrack) player.setAudioTrack(detail.audioTrack);
  else if (cmd === 'set-rate' && detail.rate !== undefined) player.setPlaybackRate(detail.rate);
  else if (cmd === 'skip') player.skipActiveSegment();
}
