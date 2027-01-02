import type { AudioQueueState, AudioTrackItem, RepeatMode } from '@openwebclient/data-types/player';
import type { EventBus } from '@openwebclient/data-types/runtime';

export type { AudioQueueState, AudioTrackItem, RepeatMode };

const AUDIO_QUEUE_EVENT = /*#__PURE__*/ Object.freeze({
  ENQUEUE: 'audio:enqueue',
  PLAYSTATE: 'audio:playstate',
  TRACK_CHANGE: 'audio:track-change',
  SHUFFLE: 'audio:shuffle',
  REPEAT: 'audio:repeat',
  CLEAR: 'audio:clear',
} as const);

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
    return emit(AUDIO_QUEUE_EVENT.ENQUEUE, { track });
  };

  const togglePlay = (): AudioQueueState => {
    if (state.tracks.length === 0) return getState();
    if (state.currentIndex === -1) state.currentIndex = 0;
    state.playing = !state.playing;
    return emit(AUDIO_QUEUE_EVENT.PLAYSTATE, { playing: state.playing });
  };

  const next = (): AudioQueueState => {
    if (state.tracks.length === 0) return getState();
    if (state.repeat === 'one') return emit(AUDIO_QUEUE_EVENT.TRACK_CHANGE);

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

    return emit(AUDIO_QUEUE_EVENT.TRACK_CHANGE);
  };

  const prev = (): AudioQueueState => {
    if (state.tracks.length === 0) return getState();
    state.currentIndex = Math.max(0, state.currentIndex - 1);
    return emit(AUDIO_QUEUE_EVENT.TRACK_CHANGE);
  };

  const toggleShuffle = (): AudioQueueState => {
    state.shuffle = !state.shuffle;
    return emit(AUDIO_QUEUE_EVENT.SHUFFLE, { shuffle: state.shuffle });
  };

  const cycleRepeat = (): AudioQueueState => {
    const order: readonly RepeatMode[] = ['off', 'all', 'one'];
    state.repeat = order[(order.indexOf(state.repeat) + 1) % order.length] ?? 'off';
    return emit(AUDIO_QUEUE_EVENT.REPEAT, { repeat: state.repeat });
  };

  const clear = (): AudioQueueState => {
    state = { tracks: [], currentIndex: -1, playing: false, shuffle: false, repeat: 'off' };
    return emit(AUDIO_QUEUE_EVENT.CLEAR);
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
