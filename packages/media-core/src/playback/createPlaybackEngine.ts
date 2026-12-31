import { STORE_ACTIONS } from '@openwebclient/core';
import type { MediaItem } from '@openwebclient/data-types/media';
import { PLAY_METHOD, PLAYBACK_STATUS, PLAYER_EVENT, type PlayerEvent } from '@openwebclient/data-types/player';
import type { EventBus, ReactiveStore } from '@openwebclient/data-types/runtime';
import type { DeviceContext } from '@openwebclient/data-types/device';
import type { LoadPlaybackOptions, MediaPlaybackErrorInput, PlaybackEngine, PlaybackState, SubtitleStyleOptions } from '../types/index.ts';
import { createInitialPlaybackState } from './initialState.ts';
import { evaluateMediaErrorTransition } from './decodeFallback.ts';
import { computeSeekState, emitPlaybackEvent } from './playbackHelpers.ts';

/** Dependency injection and stream concurrency options for the playback state engine. */
export interface CreatePlaybackEngineOptions {
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  store?: ReactiveStore | null;
  maxConcurrentStreams?: number;
  maxDirectPlayFallbacks?: number;
}

export const createPlaybackEngine = ({
  deviceContext,
  eventBus = null,
  store = null,
  maxConcurrentStreams = 4,
  maxDirectPlayFallbacks = 1,
}: CreatePlaybackEngineOptions = {}): PlaybackEngine => {
  let state: PlaybackState = createInitialPlaybackState(deviceContext);
  let fallbackAttempts = 0;

  const sync = (eventName: PlayerEvent, extra: Record<string, unknown> = {}): PlaybackState => {
    if (store) {
      store.dispatch(STORE_ACTIONS.PLAYHEAD_UPDATE, {
        itemId: state.item?.id ?? null,
        positionSec: state.positionSec,
        durationSec: state.durationSec,
        state: state.status,
      });
    }
    emitPlaybackEvent(eventBus, eventName, state, extra);
    return { ...state };
  };

  const load = (
    item: Partial<MediaItem> & { id: string },
    { activeStreams = 1, upNextItem = null, playbackInfo = null }: LoadPlaybackOptions = {},
  ): PlaybackState => {
    const limit = playbackInfo?.maxConcurrentStreams ?? maxConcurrentStreams;
    const currentStreams = playbackInfo?.activeStreams ?? activeStreams;
    if (currentStreams > limit) {
      state = { ...state, status: PLAYBACK_STATUS.ERROR, activeStreams: currentStreams };
      return sync(PLAYER_EVENT.CONCURRENCY_LIMIT, { maxConcurrentStreams: limit, activeStreams: currentStreams });
    }

    fallbackAttempts = 0;
    state = {
      ...state,
      status: PLAYBACK_STATUS.PLAYING,
      item: playbackInfo?.skipSegments?.length
        ? { ...item, skipSegments: playbackInfo.skipSegments }
        : item,
      positionSec: item.resumeSec || 0,
      durationSec: item.durationSec || 0,
      isLive: Boolean(item.isLive),
      playMethod: playbackInfo?.playMethod || PLAY_METHOD.DIRECT_STREAM,
      streamUrl: playbackInfo?.streamUrl || null,
      audioTracks: playbackInfo?.audioTracks || state.audioTracks,
      subtitleTracks: playbackInfo?.subtitleTracks || state.subtitleTracks,
      activeStreams: currentStreams,
      activeSkipSegment: null,
      activeAdBreak: null,
      upNextItem,
      upNextCountdownSec: 0,
    };
    return sync(PLAYER_EVENT.LOADED, { item, playbackInfo });
  };

  const seek = (targetSec: number): PlaybackState => {
    if (state.status === PLAYBACK_STATUS.AD_BREAK) {
      return sync(PLAYER_EVENT.SEEK_BLOCKED, { reason: 'ad-break-active' });
    }
    state = computeSeekState(state, targetSec);
    return sync(PLAYER_EVENT.TIMEUPDATE, { positionSec: state.positionSec });
  };

  return Object.freeze({
    getState: () => ({ ...state }),
    load,
    play() {
      if (state.status === PLAYBACK_STATUS.AD_BREAK) return { ...state };
      state = { ...state, status: PLAYBACK_STATUS.PLAYING };
      return sync(PLAYER_EVENT.PLAY);
    },
    pause() {
      if (state.status === PLAYBACK_STATUS.AD_BREAK) return { ...state };
      state = { ...state, status: PLAYBACK_STATUS.PAUSED };
      return sync(PLAYER_EVENT.PAUSE);
    },
    seek,
    skipActiveSegment() {
      if (!state.activeSkipSegment) return { ...state };
      const skipped = state.activeSkipSegment;
      const next = seek(skipped.endSec);
      sync(PLAYER_EVENT.SKIP, { segment: skipped, targetSec: skipped.endSec });
      return next;
    },
    stop() {
      const stoppedItemId = state.item?.id ?? null;
      const stoppedAtSec = state.positionSec;
      state = { ...state, status: PLAYBACK_STATUS.IDLE, activeSkipSegment: null, activeAdBreak: null, upNextCountdownSec: 0 };
      return sync(PLAYER_EVENT.STOPPED, { stoppedItemId, stoppedAtSec });
    },
    startAdBreak(adBreak: Record<string, unknown>) {
      state = { ...state, status: PLAYBACK_STATUS.AD_BREAK, activeAdBreak: adBreak };
      return sync(PLAYER_EVENT.AD_START, { adBreak });
    },
    endAdBreak() {
      const finished = state.activeAdBreak;
      state = { ...state, status: PLAYBACK_STATUS.PLAYING, activeAdBreak: null };
      return sync(PLAYER_EVENT.AD_END, { adBreak: finished });
    },
    setAudioTrack(track: string) { state = { ...state, audioTrack: track }; return sync(PLAYER_EVENT.AUDIO_CHANGE, { audioTrack: track }); },
    setSubtitleTrack(track: string) { state = { ...state, subtitleTrack: track }; return sync(PLAYER_EVENT.SUBTITLE_CHANGE, { subtitleTrack: track }); },
    setPlaybackRate(rate: number) {
      const clamped = Math.max(0.5, Math.min(2, Number(rate) || 1));
      state = { ...state, playbackRate: clamped };
      return sync(PLAYER_EVENT.RATE_CHANGE, { playbackRate: clamped });
    },
    setSubtitleStyle(stylePatch: Partial<SubtitleStyleOptions>) {
      state = { ...state, subtitleStyle: { ...state.subtitleStyle, ...stylePatch } };
      return sync(PLAYER_EVENT.SUBTITLE_STYLE_CHANGE, { subtitleStyle: state.subtitleStyle });
    },
    sendHeartbeat: () =>
      sync(PLAYER_EVENT.HEARTBEAT, { itemId: state.item?.id ?? null, positionSec: state.positionSec }),
    complete() {
      state = { ...state, status: PLAYBACK_STATUS.ENDED, positionSec: state.durationSec };
      return sync(PLAYER_EVENT.ENDED, { upNextItem: state.upNextItem });
    },
    reportMediaError(error: MediaPlaybackErrorInput) {
      const decision = evaluateMediaErrorTransition(state, error, fallbackAttempts, maxDirectPlayFallbacks);
      fallbackAttempts = decision.nextAttempts;
      state = decision.nextState;
      return sync(decision.eventName, decision.extra);
    },
  });
};
