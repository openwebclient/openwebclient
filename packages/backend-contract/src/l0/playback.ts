/** Streaming transport protocol advertised by a `PlaybackSourceDescriptor`. */
export type L0PlaybackProtocol = 'hls' | 'dash' | 'mp4' | 'webm' | 'mkv' | 'webrtc' | 'audio' | (string & {});

/** Content protection scheme required for playback decryption. */
export type L0DrmScheme = 'none' | 'widevine' | 'fairplay' | 'playready' | 'clearkey' | (string & {});

/** Normalized subtitle or closed-caption track attached to an L0 playback source. */
export interface L0SubtitleDescriptor {
  readonly id: string;
  readonly language: string;
  readonly label: string;
  readonly format: 'vtt' | 'srt' | 'ass' | 'ttml' | (string & {});
  readonly url?: string;
  readonly codec?: string;
  readonly fallbackUrls?: ReadonlyArray<string>;
  readonly requiresServerBurnIn?: boolean;
  readonly embedded?: boolean;
  readonly forced?: boolean;
  readonly default?: boolean;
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
  readonly subtitles?: ReadonlyArray<L0SubtitleDescriptor>;
  readonly trickplay?: L0TrickplayDescriptor | null;
}

/** Constructs an immutable, normalized `PlaybackSourceDescriptor`. */
export const createPlaybackSourceDescriptor = (input: CreatePlaybackSourceInput): PlaybackSourceDescriptor => {
  const url = input.url.trim();
  if (!url) throw new Error('PlaybackSourceDescriptor requires a non-empty "url".');
  if (!input.protocol) throw new Error('PlaybackSourceDescriptor requires a non-empty "protocol".');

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
    subtitles,
    trickplay,
  });
};

/** Runtime type guard verifying whether `value` matches `PlaybackSourceDescriptor`. */
export const isPlaybackSourceDescriptor = (value: unknown): value is PlaybackSourceDescriptor => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;

  const url = Reflect.get(value, 'url');
  const protocol = Reflect.get(value, 'protocol');
  const container = Reflect.get(value, 'container');
  if (typeof url !== 'string' || !url || typeof protocol !== 'string' || !protocol) return false;

  const drmScheme = Reflect.get(value, 'drmScheme');
  const subtitles = Reflect.get(value, 'subtitles');
  const trickplay = Reflect.get(value, 'trickplay');

  return (
    typeof container === 'string' &&
    typeof drmScheme === 'string' &&
    Array.isArray(subtitles) &&
    (trickplay === null || typeof trickplay === 'object')
  );
};
