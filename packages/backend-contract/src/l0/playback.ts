import {
  TRACK_SWITCH_MODE,
  TRACK_SWITCH_MODES,
  type PlaybackAudioTrackDescriptor,
  type PlaybackSessionRequest,
  type PlaybackSubtitleTrackDescriptor,
  type TrackSwitchMode,
} from '@openwebclient/data-types/backend';

export {
  TRACK_SWITCH_MODE,
  TRACK_SWITCH_MODES,
  type PlaybackAudioTrackDescriptor as L0AudioTrackDescriptor,
  type PlaybackSessionRequest,
  type TrackSwitchMode,
};

/** Streaming transport protocol advertised by a `PlaybackSourceDescriptor`. */
export type L0PlaybackProtocol = 'hls' | 'dash' | 'mp4' | 'webm' | 'mkv' | 'webrtc' | 'audio' | (string & {});

/** Content protection scheme required for playback decryption. */
export type L0DrmScheme = 'none' | 'widevine' | 'fairplay' | 'playready' | 'clearkey' | (string & {});

/** Normalized subtitle or closed-caption track attached to an L0 playback source. */
export interface L0SubtitleDescriptor extends PlaybackSubtitleTrackDescriptor {
  readonly format: 'vtt' | 'srt' | 'ass' | 'ttml' | (string & {});
}

/** Normalized scrub-preview sprite sheet metadata for timeline trickplay. */
export interface L0TrickplayDescriptor {
  readonly width: number;
  readonly height: number;
  readonly intervalMs: number;
  readonly spriteUrls: ReadonlyArray<string>;
  readonly tileWidth?: number;
  readonly tileHeight?: number;
}

/** Canonical L0 stream source descriptor consumed by player adapters across providers. */
export interface PlaybackSourceDescriptor {
  readonly url: string;
  readonly protocol: L0PlaybackProtocol;
  readonly container: string;
  readonly videoCodec: string | null;
  readonly audioCodec: string | null;
  readonly bitrateBps: number | null;
  readonly drmScheme: L0DrmScheme;
  readonly audioTracks: ReadonlyArray<PlaybackAudioTrackDescriptor>;
  readonly subtitles: ReadonlyArray<L0SubtitleDescriptor>;
  readonly trickplay: L0TrickplayDescriptor | null;
}

/** Partial inputs accepted by `createPlaybackSourceDescriptor`. */
export interface CreatePlaybackSourceInput {
  readonly url: string;
  readonly protocol: L0PlaybackProtocol;
  readonly container?: string;
  readonly videoCodec?: string | null;
  readonly audioCodec?: string | null;
  readonly bitrateBps?: number | null;
  readonly drmScheme?: L0DrmScheme;
  readonly audioTracks?: ReadonlyArray<PlaybackAudioTrackDescriptor>;
  readonly subtitles?: ReadonlyArray<L0SubtitleDescriptor>;
  readonly trickplay?: L0TrickplayDescriptor | null;
}

/** Provider-agnostic port for resolving or re-negotiating playback sessions with selected tracks. */
export interface PlaybackSessionNegotiatorPort {
  resolveSession(req: PlaybackSessionRequest): Promise<PlaybackSourceDescriptor>;
}

/** Constructs an immutable, normalized `PlaybackSourceDescriptor`. */
export const createPlaybackSourceDescriptor = (input: CreatePlaybackSourceInput): PlaybackSourceDescriptor => {
  const url = input.url.trim();
  if (!url) throw new Error('PlaybackSourceDescriptor requires a non-empty "url".');
  if (!input.protocol) throw new Error('PlaybackSourceDescriptor requires a non-empty "protocol".');

  const audioTracks = Object.freeze((input.audioTracks ?? []).map((track) => Object.freeze({ ...track })));
  const subtitles = Object.freeze((input.subtitles ?? []).map((sub) => Object.freeze({ ...sub })));
  const trickplay = input.trickplay
    ? Object.freeze({
        ...input.trickplay,
        spriteUrls: Object.freeze([...input.trickplay.spriteUrls]),
      })
    : null;

  return Object.freeze({
    url,
    protocol: input.protocol,
    container: input.container ?? input.protocol,
    videoCodec: input.videoCodec ?? null,
    audioCodec: input.audioCodec ?? null,
    bitrateBps: typeof input.bitrateBps === 'number' && Number.isFinite(input.bitrateBps) ? input.bitrateBps : null,
    drmScheme: input.drmScheme ?? 'none',
    audioTracks,
    subtitles,
    trickplay,
  });
};

const VALID_SWITCH_MODES = new Set<string>(TRACK_SWITCH_MODES);

const isValidAudioTrack = (track: unknown): boolean => {
  if (!track || typeof track !== 'object' || Array.isArray(track)) return false;
  const id = Reflect.get(track, 'id');
  const language = Reflect.get(track, 'language');
  const label = Reflect.get(track, 'label');
  const switchMode = Reflect.get(track, 'switchMode');
  return typeof id === 'string' && typeof language === 'string' && typeof label === 'string' && typeof switchMode === 'string' && VALID_SWITCH_MODES.has(switchMode);
};

/** Runtime type guard verifying whether `value` matches `PlaybackSourceDescriptor`. */
export const isPlaybackSourceDescriptor = (value: unknown): value is PlaybackSourceDescriptor => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;

  const url = Reflect.get(value, 'url');
  const protocol = Reflect.get(value, 'protocol');
  const container = Reflect.get(value, 'container');
  if (typeof url !== 'string' || !url || typeof protocol !== 'string' || !protocol) return false;

  const drmScheme = Reflect.get(value, 'drmScheme');
  const audioTracks = Reflect.get(value, 'audioTracks');
  const subtitles = Reflect.get(value, 'subtitles');
  const trickplay = Reflect.get(value, 'trickplay');

  return (
    typeof container === 'string' &&
    typeof drmScheme === 'string' &&
    (audioTracks === undefined || (Array.isArray(audioTracks) && audioTracks.every(isValidAudioTrack))) &&
    Array.isArray(subtitles) &&
    (trickplay === null || typeof trickplay === 'object')
  );
};
