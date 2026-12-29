/** Live player view snapshot preserved across engine state transitions while a stream is loaded. */
export interface LivePlayerViewSnapshot<TLoading = string> {
  readonly positionSec: number;
  readonly durationSec: number;
  readonly audioTracks: string[];
  readonly subtitleTracks: string[];
  readonly status?: string;
  readonly loadingState?: TLoading;
  readonly autoplayBlocked?: boolean;
}

/** Merges updated engine state without stomping live playhead position or adaptive stream tracks. */
export const mergePlayerViewState = <
  TState extends { durationSec: number; audioTracks: string[]; subtitleTracks: string[]; status?: string },
  TLoading = string,
>(
  next: TState,
  current: LivePlayerViewSnapshot<TLoading>,
  streamLoaded: boolean,
): TState & { loadingState?: TLoading; autoplayBlocked?: boolean } => {
  if (!streamLoaded) return next;
  const keepStatus =
    current.status === 'paused' ||
    current.status === 'buffering' ||
    current.status === 'playing' ||
    current.status === 'ended';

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
