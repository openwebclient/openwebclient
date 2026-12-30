import type { VideoElementLike } from '@openwebclient/data-types/player';
import type { MediaElementSourceLike } from '@openwebclient/data-types/player-ui';

export type { MediaElementSourceLike };

const isVideoElementLike = (value: unknown): value is VideoElementLike => {
  if (!value || typeof value !== 'object') return false;
  if (!('currentTime' in value) || !('duration' in value) || !('playbackRate' in value)) return false;
  return (
    typeof Reflect.get(value, 'load') === 'function' ||
    typeof Reflect.get(value, 'play') === 'function' ||
    typeof Reflect.get(value, 'addEventListener') === 'function'
  );
};

/**
 * Resolves the real DOM media element behind a structural `VideoElementLike` wrapper.
 * Direct media elements and unwrapped test doubles pass through unchanged; malformed
 * `getMediaElement()` results fail fast instead of hanging inside an adaptive SDK.
 */
export const resolveMediaElementSource = (videoElement: VideoElementLike): VideoElementLike => {
  const candidate: unknown = videoElement;
  if (!candidate || typeof candidate !== 'object' || !('getMediaElement' in candidate)) return videoElement;

  const getter = Reflect.get(candidate, 'getMediaElement');
  if (typeof getter !== 'function') return videoElement;

  const source: unknown = Reflect.apply(getter, candidate, []);
  if (!isVideoElementLike(source)) {
    throw new TypeError('getMediaElement() must return a media element compatible with VideoElementLike.');
  }
  return source;
};
