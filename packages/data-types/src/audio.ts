/** Audio track metadata queued for sequential, shuffled, or repeated playback. */
export interface AudioTrackItem {
  id?: string;
  title?: string;
  artist?: string | null;
  album?: string | null;
  durationSec?: number;
  [key: string]: unknown;
}

export type RepeatMode = 'off' | 'all' | 'one';

/** Immutable snapshot of the active audio playback queue and transport flags. */
export interface AudioQueueState {
  tracks: AudioTrackItem[];
  currentIndex: number;
  playing: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  currentTrack: AudioTrackItem | null;
}
