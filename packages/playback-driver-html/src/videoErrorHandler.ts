import type { VideoElementLike } from '@openwebclient/data-types/player';
import type { EventBus } from '@openwebclient/data-types/runtime';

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

/** Reads `video.error` without assuming DOM `MediaError` prototypes exist in mock harnesses. */
export const readVideoMediaError = (video: VideoElementLike): { readonly code: number; readonly message: string } => {
  const rawError = Reflect.get(video, 'error');
  const errObj = rawError && typeof rawError === 'object' ? rawError : null;
  const rawCode = errObj ? Reflect.get(errObj, 'code') : 0;
  const code = typeof rawCode === 'number' && Number.isFinite(rawCode) ? rawCode : 0;
  const rawMsg = errObj ? Reflect.get(errObj, 'message') : '';
  const message = typeof rawMsg === 'string' && rawMsg.trim()
    ? rawMsg.trim()
    : code === 3
      ? 'MEDIA_ERR_DECODE'
      : `MEDIA_ERR_${code}`;

  return { code, message };
};

/** Emits canonical `video:error`, `playback:error`, and `playback:decode-error` signals. */
export const emitVideoErrorEvent = (
  eventBus: EventBus | null,
  video: VideoElementLike,
  context: { readonly isStartup: boolean; readonly streamUrl: string; readonly format: string },
): VideoMediaErrorPayload => {
  const { code, message } = readVideoMediaError(video);
  const isDecodeError = code === 3 || /MEDIA_ERR_DECODE/i.test(message);
  const payload: VideoMediaErrorPayload = {
    code,
    message,
    isDecodeError,
    isStartup: context.isStartup,
    currentTime: video.currentTime || 0,
    streamUrl: context.streamUrl,
    format: context.format,
  };

  eventBus?.emit('video:error', payload);
  eventBus?.emit('playback:error', payload);
  if (isDecodeError) eventBus?.emit('playback:decode-error', payload);
  return payload;
};
