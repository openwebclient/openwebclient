import type { EventBus } from '@openwebclient/core/types';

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

export const createAudioQueue = ({ eventBus = null }: { eventBus?: EventBus | null } = {}) => {
  let state: Omit<AudioQueueState, 'currentTrack'> = {
    tracks: [],
    currentIndex: -1,
    playing: false,
    shuffle: false,
    repeat: 'off',
  };

  const getState = (): AudioQueueState => {
    return {
      ...state,
      tracks: state.tracks.slice(),
      currentTrack: state.currentIndex >= 0 ? (state.tracks[state.currentIndex] ?? null) : null,
    };
  };

  const emit = (type: string, extra: Record<string, unknown> = {}): AudioQueueState => {
    const snap = getState();
    if (eventBus) eventBus.emit(type, { state: snap, ...extra });
    return snap;
  };

  const enqueue = (track: AudioTrackItem, { playNow = false } = {}): AudioQueueState => {
    state.tracks.push(track);
    if (playNow || state.currentIndex === -1) {
      state.currentIndex = state.tracks.length - 1;
      state.playing = true;
    }
    return emit('audio:enqueue', { track });
  };

  const togglePlay = (): AudioQueueState => {
    if (state.tracks.length === 0) return getState();
    if (state.currentIndex === -1) state.currentIndex = 0;
    state.playing = !state.playing;
    return emit('audio:playstate', { playing: state.playing });
  };

  const next = (): AudioQueueState => {
    if (state.tracks.length === 0) return getState();
    if (state.repeat === 'one') return emit('audio:track-change');

    if (state.shuffle && state.tracks.length > 1) {
      state.currentIndex =
        (state.currentIndex + 1 + Math.floor(Math.random() * (state.tracks.length - 1))) %
        state.tracks.length;
    } else if (state.currentIndex + 1 < state.tracks.length) {
      state.currentIndex += 1;
    } else if (state.repeat === 'all') {
      state.currentIndex = 0;
    } else {
      state.playing = false;
    }

    return emit('audio:track-change');
  };

  const prev = (): AudioQueueState => {
    if (state.tracks.length === 0) return getState();
    state.currentIndex = Math.max(0, state.currentIndex - 1);
    return emit('audio:track-change');
  };

  const toggleShuffle = (): AudioQueueState => {
    state.shuffle = !state.shuffle;
    return emit('audio:shuffle', { shuffle: state.shuffle });
  };

  const cycleRepeat = (): AudioQueueState => {
    const order: readonly RepeatMode[] = ['off', 'all', 'one'];
    state.repeat = order[(order.indexOf(state.repeat) + 1) % order.length] ?? 'off';
    return emit('audio:repeat', { repeat: state.repeat });
  };

  const clear = (): AudioQueueState => {
    state = { tracks: [], currentIndex: -1, playing: false, shuffle: false, repeat: 'off' };
    return emit('audio:clear');
  };

  return Object.freeze({
    getState,
    enqueue,
    togglePlay,
    next,
    prev,
    toggleShuffle,
    cycleRepeat,
    clear,
  });
};
