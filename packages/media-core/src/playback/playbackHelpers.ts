import { PLAYBACK_EVENT_PREFIX, PLAYER_EVENT_PREFIX, type PlayerEvent } from '@openwebclient/data-types/player';
import type { EventBus } from '@openwebclient/data-types/runtime';
import type { PlaybackState } from '../types/index.ts';

export const computeSeekState = (state: PlaybackState, targetSec: number): PlaybackState => {
  // Live HLS/DASH presenters report presentation-epoch positions (e.g. 42150s) against a
  // duration that is 0/Infinity or nominal channel length; clamping those would teleport
  // live scrubs back to the start of the timeline.
  const upperBound = state.isLive ? targetSec : state.durationSec || targetSec;
  const clamped = Math.max(0, Math.min(upperBound, targetSec));
  const segments = state.item?.skipSegments || [];
  const activeSkipSegment =
    segments.find((seg) => clamped >= seg.startSec && clamped < seg.endSec) ??
    null;

  let upNextCountdownSec = 0;
  if (
    !state.isLive &&
    state.upNextItem &&
    state.durationSec > 0 &&
    state.durationSec - clamped <= 15
  ) {
    upNextCountdownSec = Math.max(1, Math.ceil(state.durationSec - clamped));
  }

  return {
    ...state,
    positionSec: clamped,
    activeSkipSegment,
    upNextCountdownSec,
  };
};

export const emitPlaybackEvent = (
  eventBus: EventBus | null | undefined,
  eventName: PlayerEvent,
  state: PlaybackState,
  extra: Record<string, unknown> = {},
): void => {
  if (!eventBus || !eventName) return;

  const payload = {
    itemId: state.item?.id ?? null,
    videoId: state.item?.id ?? null,
    content: state.item,
    positionSec: state.positionSec,
    durationSec: state.durationSec,
    audioLocale: state.audioTrack,
    state: { ...state },
    ...extra,
  };

  eventBus.emit(eventName, payload);
  if (eventName.startsWith(PLAYER_EVENT_PREFIX)) {
    eventBus.emit(`${PLAYBACK_EVENT_PREFIX}${eventName.slice(PLAYER_EVENT_PREFIX.length)}`, payload);
  }
};
