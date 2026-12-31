import { MEDIA_ERROR_CODE, MEDIA_ERROR_NAME, PLAY_METHOD, PLAYBACK_STATUS, PLAYER_EVENT } from '@openwebclient/data-types/player';
import type { PlaybackState } from '../types/index.ts';

/** Input describing a runtime media element error for bounded fallback evaluation. */
export interface MediaPlaybackErrorInput {
  code?: number;
  message?: string;
  isStartup?: boolean;
  transcodeUrl?: string | null;
}

/** Result of evaluating a media decode/playback error against DirectPlay -> Transcode fallback bounds. */
export interface DecodeFallbackDecision {
  readonly nextState: PlaybackState;
  readonly nextAttempts: number;
  readonly eventName: typeof PLAYER_EVENT.TRANSCODE_FALLBACK | typeof PLAYER_EVENT.ERROR;
  readonly extra: Record<string, unknown>;
}

/** Evaluates a media error and returns either a bounded Transcode fallback or terminal error + session cleanup. */
export const evaluateMediaErrorTransition = (
  state: PlaybackState,
  error: MediaPlaybackErrorInput,
  attempts: number,
  maxAttempts: number,
): DecodeFallbackDecision => {
  const code = error.code ?? 0;
  const message = error.message ?? (code === MEDIA_ERROR_CODE.DECODE ? MEDIA_ERROR_NAME.DECODE : 'Playback error');
  const isDecodeError = code === MEDIA_ERROR_CODE.DECODE || new RegExp(MEDIA_ERROR_NAME.DECODE, 'i').test(message);

  if (state.playMethod === PLAY_METHOD.DIRECT_PLAY && isDecodeError && attempts < maxAttempts) {
    const nextAttempts = attempts + 1;
    const nextUrl = error.transcodeUrl ?? state.streamUrl;
    return {
      nextState: { ...state, status: PLAYBACK_STATUS.PLAYING, playMethod: PLAY_METHOD.TRANSCODE, streamUrl: nextUrl, positionSec: 0 },
      nextAttempts,
      eventName: PLAYER_EVENT.TRANSCODE_FALLBACK,
      extra: {
        reason: MEDIA_ERROR_NAME.DECODE,
        previousPlayMethod: PLAY_METHOD.DIRECT_PLAY,
        playMethod: PLAY_METHOD.TRANSCODE,
        attempt: nextAttempts,
        maxAttempts,
        transcodeUrl: nextUrl,
      },
    };
  }

  return {
    nextState: {
      ...state,
      status: PLAYBACK_STATUS.ERROR,
      activeSkipSegment: null,
      activeAdBreak: null,
      upNextCountdownSec: 0,
    },
    nextAttempts: attempts,
    eventName: PLAYER_EVENT.ERROR,
    extra: {
      code,
      message,
      playMethod: state.playMethod,
      fallbackExhausted: isDecodeError && attempts >= maxAttempts,
      cleanupRequired: true,
      stoppedItemId: state.item?.id ?? null,
    },
  };
};
