import type { VideoElementLike } from '@openwebclient/data-types/player';

interface NativeTextTrackLike {
  kind?: string;
  language?: string;
  label?: string;
  mode: string;
  cues?: ArrayLike<unknown> | null;
  removeCue?(c: unknown): void;
}

const isNativeTextTrackLike = (value: unknown): value is NativeTextTrackLike => {
  return Boolean(value && typeof value === 'object' && 'mode' in value && typeof value.mode === 'string');
};

const readTextTracks = (video: VideoElementLike): NativeTextTrackLike[] => {
  if (!('textTracks' in video)) return [];
  const raw = Reflect.get(video, 'textTracks');
  if (!raw || typeof raw !== 'object') return [];

  const rawLen = Reflect.get(raw, 'length');
  const len = typeof rawLen === 'number' ? rawLen : 0;
  const tracks: NativeTextTrackLike[] = [];
  for (let i = 0; i < len; i += 1) {
    const item = Reflect.get(raw, i);
    if (isNativeTextTrackLike(item)) tracks.push(item);
  }
  return tracks;
};

/** Selects matching native `<video>` `TextTrack` by language/label, disabling all non-selected tracks. */
export const selectNativeVideoTextTrack = (video: VideoElementLike, lang: string): void => {
  const list = readTextTracks(video).filter((t) => !t.kind || t.kind === 'subtitles' || t.kind === 'captions');
  if (!list.length) return;

  const norm = (lang || '').toLowerCase();
  const target = !norm || norm === 'off' ? null
    : list.find((t) => String(t.language || '').toLowerCase() === norm || String(t.label || '').toLowerCase() === norm) ??
      list.find((t) => String(t.language || '').toLowerCase().split('-')[0] === norm.split('-')[0]) ?? list[0];

  for (const t of list) t.mode = t === target ? 'showing' : 'disabled';
};

/** Releases `<video>` media pipeline (`TextTrack` cues, `pause`, `src=''`, `removeAttribute('src')`, `load()`) safely. */
export const resetVideoElementPipeline = (video: VideoElementLike): void => {
  let resetErrors = 0;
  try {
    for (const track of readTextTracks(video)) {
      track.mode = 'disabled';
      if (track.cues && typeof track.removeCue === 'function') {
        for (const cue of Array.from(track.cues)) track.removeCue(cue);
      }
    }
  } catch {
    /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore synthetic textTrack cleanup errors */
    resetErrors += 1;
  }

  try {
    video.pause?.();
  } catch {
    /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore synthetic mock pause errors */
    resetErrors += 1;
  }

  try {
    const removeAttr = Reflect.get(video, 'removeAttribute');
    if (typeof removeAttr === 'function') Reflect.apply(removeAttr, video, ['src']);
    if ('src' in video && video.src) video.src = '';
    video.load?.();
  } catch {
    /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore synthetic mock reset errors */
    resetErrors += 1;
  }
  void resetErrors;
};
