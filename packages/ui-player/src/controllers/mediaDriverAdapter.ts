import type { StreamAdapterLike, VideoElementLike } from '@openwebclient/data-types/player';
import type { MediaElementSourceLike } from '@openwebclient/data-types/player-ui';
import { readRecordNumber } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import { CAPTION_TRACK_MODE } from '../playerEnums.ts';
import { DEFAULT_AUDIO_TRACK_LABEL } from '../playerLabels.ts';
import { extractTextTrackLabels } from '../playerViewSync.ts';

/** Wraps an `HTMLVideoElement` as a structural `VideoElementLike` without unsafe type casts. */
export const toVideoElementLike = (video: HTMLVideoElement): VideoElementLike & MediaElementSourceLike => {
  const listenerMap = new WeakMap<(ev: unknown) => void, EventListener>();

  return {
    getMediaElement: () => video,
    get src() { return video.src; },
    set src(val: string) {
      if (!val) video.removeAttribute('src');
      else video.src = val;
    },
    get currentTime() { return video.currentTime; },
    set currentTime(val: number) { video.currentTime = val; },
    get duration() { return video.duration; },
    get playbackRate() { return video.playbackRate; },
    set playbackRate(val: number) { video.playbackRate = val; },
    buffered: video.buffered,
    load: () => video.load?.(),
    play: () => video.play?.() ?? Promise.resolve(),
    pause: () => video.pause?.(),
    addEventListener: (type, listener) => {
      if (typeof video.addEventListener !== 'function') return;
      const wrapped: EventListener = (ev) => listener(ev);
      listenerMap.set(listener, wrapped);
      video.addEventListener(type, wrapped);
    },
    removeEventListener: (type, listener) => {
      if (typeof video.removeEventListener !== 'function') return;
      const wrapped = listenerMap.get(listener);
      if (wrapped) video.removeEventListener(type, wrapped);
    },
  };
};

/** Normalizes unknown adapter track records into label inputs. */
const toTrackRecords = (rawTracks: unknown[] | undefined): ReadonlyArray<{ language?: string; label?: string | null; originalTextId?: string | null }> | null => {
  if (!Array.isArray(rawTracks)) return null;
  return rawTracks.filter((item): item is { language?: string; label?: string | null; originalTextId?: string | null } =>
    Boolean(item && typeof item === 'object'));
};

/** Synchronizes audio/text tracks discovered by the playback adapter into `host._state`. */
export const syncDiscoveredMediaTracks = (
  host: VideoPlayerHostLike,
  adapter: StreamAdapterLike | null,
  hasExplicitSubtitlesUrl: boolean,
): void => {
  const shakaLangs = adapter?.getAudioLanguages?.();
  const textLabels = extractTextTrackLabels(toTrackRecords(adapter?.getTextTracks?.()), host._els?.video);
  host._streamTextTracks = textLabels;

  const discoveredAudio = Array.isArray(shakaLangs)
    ? shakaLangs.map((l) => String(l || '').trim()).filter(Boolean)
    : [];
  const existingAudio = Array.isArray(host._state.audioTracks)
    ? host._state.audioTracks.map((l) => String(l || '').trim()).filter(Boolean)
    : [];
  const hasAuthoritativeAudio = existingAudio.length > 1 || (existingAudio.length === 1 && existingAudio[0] !== DEFAULT_AUDIO_TRACK_LABEL);

  const nextAudio =
    discoveredAudio.length > 1
      ? Array.from(new Set(discoveredAudio))
      : hasAuthoritativeAudio
        ? existingAudio
        : discoveredAudio.length > 0
          ? Array.from(new Set(discoveredAudio))
          : [DEFAULT_AUDIO_TRACK_LABEL];

  const existingSubs = Array.isArray(host._state.subtitleTracks)
    ? host._state.subtitleTracks.map((l) => String(l || '').trim()).filter(Boolean)
    : [];
  const hasEnglishStreamTrack = textLabels.some((l) => l.toLowerCase().startsWith('en'));
  const mergedSubs = Array.from(
    new Set([
      CAPTION_TRACK_MODE.OFF,
      ...existingSubs.filter((t) => t !== CAPTION_TRACK_MODE.OFF),
      ...textLabels,
      ...(host._cues.length > 0 && (!hasEnglishStreamTrack || hasExplicitSubtitlesUrl) ? ['en-US'] : []),
      ...(host._assBridge ? ['ass'] : []),
    ]),
  );

  const nextAudioTrack = nextAudio.includes(host._state.audioTrack) ? host._state.audioTrack : (nextAudio[0] ?? DEFAULT_AUDIO_TRACK_LABEL);
  const nextSubTrack = mergedSubs.includes(host._state.subtitleTrack) ? host._state.subtitleTrack : CAPTION_TRACK_MODE.OFF;

  host._state = {
    ...host._state,
    audioTracks: nextAudio,
    audioTrack: nextAudioTrack,
    subtitleTracks: mergedSubs,
    subtitleTrack: nextSubTrack,
  };
  if (nextSubTrack && nextSubTrack !== CAPTION_TRACK_MODE.OFF) {
    host._driver?.selectTextTrack(nextSubTrack);
  }
};

/** Reads `readyState` safely from a real or synthetic `<video>` element. */
export const readVideoReadyState = (video: unknown): number => {
  return video && typeof video === 'object' ? (readRecordNumber(video, 'readyState') ?? 0) : 0;
};
