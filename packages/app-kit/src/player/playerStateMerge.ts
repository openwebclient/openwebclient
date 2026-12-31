import type {
  PlaybackAudioTrackDescriptor,
  PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';

/** Live player view snapshot preserved across engine state transitions while a stream is loaded. */
export interface LivePlayerViewSnapshot<TLoading = string> {
  readonly positionSec: number;
  readonly durationSec: number;
  readonly audioTracks: string[];
  readonly subtitleTracks: string[];
  readonly audioTrackDescriptors?: ReadonlyArray<PlaybackAudioTrackDescriptor>;
  readonly subtitleTrackDescriptors?: ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
  readonly status?: string;
  readonly loadingState?: TLoading;
  readonly autoplayBlocked?: boolean;
}

/** Returns true when a track list is a single-entry driver placeholder stub (`['Default']`). */
export const isDriverStubTrackList = (tracks: ReadonlyArray<string>): boolean =>
  tracks.length === 1 && tracks[0] === 'Default';

const resolvePreservedTracks = (
  current: ReadonlyArray<string>,
  next: ReadonlyArray<string>,
  descriptors?: ReadonlyArray<{ readonly label: string }>,
): string[] => {
  if (current.length > 0 && !(isDriverStubTrackList(current) && next.length > 0 && !isDriverStubTrackList(next))) {
    return [...current];
  }
  if (descriptors && descriptors.length > 0 && (next.length === 0 || isDriverStubTrackList(next))) {
    return descriptors.map((d) => d.label);
  }
  return [...next];
};

/** Merges updated engine state without stomping live playhead position, adaptive tracks, or L0 descriptors. */
export const mergePlayerViewState = <
  TState extends {
    durationSec: number;
    audioTracks: string[];
    subtitleTracks: string[];
    audioTrackDescriptors?: ReadonlyArray<PlaybackAudioTrackDescriptor>;
    subtitleTrackDescriptors?: ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
    status?: string;
  },
  TLoading = string,
>(
  next: TState,
  current: LivePlayerViewSnapshot<TLoading>,
  streamLoaded: boolean,
): TState & {
  loadingState?: TLoading;
  autoplayBlocked?: boolean;
  audioTrackDescriptors?: ReadonlyArray<PlaybackAudioTrackDescriptor>;
  subtitleTrackDescriptors?: ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
} => {
  if (!streamLoaded) return next;
  const keepStatus =
    current.status === 'paused' ||
    current.status === 'buffering' ||
    current.status === 'playing' ||
    current.status === 'ended';

  const audioTrackDescriptors = current.audioTrackDescriptors?.length
    ? current.audioTrackDescriptors
    : next.audioTrackDescriptors;
  const subtitleTrackDescriptors = current.subtitleTrackDescriptors?.length
    ? current.subtitleTrackDescriptors
    : next.subtitleTrackDescriptors;

  return {
    ...next,
    ...(keepStatus ? { status: current.status } : {}),
    ...(current.loadingState ? { loadingState: current.loadingState } : {}),
    ...(typeof current.autoplayBlocked === 'boolean' ? { autoplayBlocked: current.autoplayBlocked } : {}),
    positionSec: current.positionSec,
    durationSec: current.durationSec > 0 ? current.durationSec : next.durationSec,
    audioTracks: resolvePreservedTracks(current.audioTracks, next.audioTracks, audioTrackDescriptors),
    subtitleTracks: resolvePreservedTracks(current.subtitleTracks, next.subtitleTracks, subtitleTrackDescriptors),
    ...(audioTrackDescriptors?.length ? { audioTrackDescriptors } : {}),
    ...(subtitleTrackDescriptors?.length ? { subtitleTrackDescriptors } : {}),
  };
};
