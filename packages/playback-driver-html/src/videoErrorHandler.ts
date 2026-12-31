import {
  MEDIA_ERROR_CODE,
  MEDIA_ERROR_NAME,
  PLAYBACK_EVENT_PREFIX,
  PLAYER_EVENT,
  PLAYER_EVENT_PREFIX,
  VIDEO_ERROR_EVENT,
  type VideoElementLike,
} from '@openwebclient/data-types/player';
import type { EventBus } from '@openwebclient/data-types/runtime';

const PLAYBACK_ERROR_EVENT = `${PLAYBACK_EVENT_PREFIX}${PLAYER_EVENT.ERROR.slice(PLAYER_EVENT_PREFIX.length)}`;
const PLAYBACK_DECODE_ERROR_EVENT = `${PLAYBACK_EVENT_PREFIX}${PLAYER_EVENT.DECODE_ERROR.slice(PLAYER_EVENT_PREFIX.length)}`;

/** Normalized HTML5 video element error payload emitted on the shared event bus. */
export interface VideoMediaErrorPayload {
  readonly code: number;
  readonly message: string;
  readonly isDecodeError: boolean;
  readonly isStartup: boolean;
  readonly currentTime: number;
  readonly streamUrl: string;
  readonly format: string;
}

/** Context metadata attached to emitted video error events. */
export interface VideoErrorContext {
  readonly isStartup: boolean;
  readonly streamUrl: string;
  readonly format: string;
}

/** Reads `video.error` using the typed `VideoElementLike.error` surface. */
export const readVideoMediaError = (video: VideoElementLike): { readonly code: number; readonly message: string } => {
  const errObj = video.error ?? null;
  const rawCode = errObj?.code ?? 0;
  const code = typeof rawCode === 'number' && Number.isFinite(rawCode) ? rawCode : 0;
  const rawMsg = errObj?.message ?? '';
  const message = typeof rawMsg === 'string' && rawMsg.trim()
    ? rawMsg.trim()
    : code === MEDIA_ERROR_CODE.DECODE
      ? MEDIA_ERROR_NAME.DECODE
      : `MEDIA_ERR_${code}`;

  return { code, message };
};

/** Emits canonical `video:error`, `playback:error`, and `playback:decode-error` signals. */
export const emitVideoErrorEvent = (
  eventBus: EventBus | null,
  video: VideoElementLike,
  context: VideoErrorContext,
): VideoMediaErrorPayload => {
  const { code, message } = readVideoMediaError(video);
  const isDecodeError = code === MEDIA_ERROR_CODE.DECODE || new RegExp(MEDIA_ERROR_NAME.DECODE, 'i').test(message);
  const payload: VideoMediaErrorPayload = {
    code,
    message,
    isDecodeError,
    isStartup: context.isStartup,
    currentTime: video.currentTime || 0,
    streamUrl: context.streamUrl,
    format: context.format,
  };

  eventBus?.emit(VIDEO_ERROR_EVENT, payload);
  eventBus?.emit(PLAYBACK_ERROR_EVENT, payload);
  if (isDecodeError) eventBus?.emit(PLAYBACK_DECODE_ERROR_EVENT, payload);
  return payload;
};
