/** Frozen Jellyfin media profile stream types. */
export const JELLYFIN_PROFILE_MEDIA_TYPE = /*#__PURE__*/ Object.freeze({
  VIDEO: 'Video',
  AUDIO: 'Audio',
} as const);

/** Frozen Jellyfin transcoding transport protocols. */
export const JELLYFIN_TRANSCODE_PROTOCOL = /*#__PURE__*/ Object.freeze({
  HLS: 'hls',
  HTTP: 'http',
} as const);

/** Frozen Jellyfin subtitle delivery methods. */
export const JELLYFIN_SUBTITLE_METHOD = /*#__PURE__*/ Object.freeze({
  EXTERNAL: 'External',
  EMBED: 'Embed',
  ENCODE: 'Encode',
  DROP: 'Drop',
} as const);

export type JellyfinSubtitleMethod = (typeof JELLYFIN_SUBTITLE_METHOD)[keyof typeof JELLYFIN_SUBTITLE_METHOD];

/** Frozen Jellyfin video codec identifiers. */
export const JELLYFIN_VIDEO_CODEC = /*#__PURE__*/ Object.freeze({
  H264: 'h264',
  HEVC: 'hevc',
  VP9: 'vp9',
  AV1: 'av1',
} as const);

/** Frozen Jellyfin audio codec identifiers. */
export const JELLYFIN_AUDIO_CODEC = /*#__PURE__*/ Object.freeze({
  AAC: 'aac',
  OPUS: 'opus',
  FLAC: 'flac',
  AC3: 'ac3',
  EAC3: 'eac3',
  MP3: 'mp3',
} as const);

/** Frozen Jellyfin subtitle format identifiers. */
export const JELLYFIN_SUBTITLE_FORMAT = /*#__PURE__*/ Object.freeze({
  VTT: 'vtt',
  SRT: 'srt',
  SUBRIP: 'subrip',
  ASS: 'ass',
  SSA: 'ssa',
  PGSSUB: 'pgssub',
  DVDSUB: 'dvdsub',
  SUB: 'sub',
  DVBSUB: 'dvbsub',
} as const);

/** Frozen Jellyfin container strings for DirectPlay and Transcoding profiles. */
export const JELLYFIN_MEDIA_CONTAINER = /*#__PURE__*/ Object.freeze({
  MP4_VIDEO: 'mp4,m4v,mov',
  WEBM: 'webm',
  MP4: 'mp4',
  MP3: 'mp3',
  TS: 'ts',
  AUDIO_DIRECT: 'mp3,aac,m4a,flac,ogg,webm',
  CAPABILITIES_VIDEO: 'mp4,m4v,webm',
  CAPABILITIES_AUDIO: 'mp3,flac,ogg,aac',
} as const);

/** Coupled descriptor for a probed video codec. */
export interface VideoCodecProbeDescriptor {
  readonly codec: (typeof JELLYFIN_VIDEO_CODEC)[keyof typeof JELLYFIN_VIDEO_CODEC];
  readonly mime: string;
  readonly enablesWebm: boolean;
}

/** Coupled descriptor for a probed audio codec. */
export interface AudioCodecProbeDescriptor {
  readonly codec: (typeof JELLYFIN_AUDIO_CODEC)[keyof typeof JELLYFIN_AUDIO_CODEC];
  readonly mime: string;
}

/** Coupled descriptor for subtitle delivery rule resolution. */
export interface SubtitleProfileRule {
  readonly format: (typeof JELLYFIN_SUBTITLE_FORMAT)[keyof typeof JELLYFIN_SUBTITLE_FORMAT];
  readonly method: JellyfinSubtitleMethod;
  readonly fallbackWithoutWasm?: JellyfinSubtitleMethod;
}

/** Frozen registry of W3C MediaCapabilities video codec probes. */
export const VIDEO_CODEC_PROBES: readonly VideoCodecProbeDescriptor[] = Object.freeze([
  Object.freeze({ codec: JELLYFIN_VIDEO_CODEC.H264, mime: 'video/mp4; codecs="avc1.640028"', enablesWebm: false }),
  Object.freeze({ codec: JELLYFIN_VIDEO_CODEC.HEVC, mime: 'video/mp4; codecs="hvc1.1.6.L120.90"', enablesWebm: false }),
  Object.freeze({ codec: JELLYFIN_VIDEO_CODEC.VP9, mime: 'video/webm; codecs="vp09.00.41.08"', enablesWebm: true }),
  Object.freeze({ codec: JELLYFIN_VIDEO_CODEC.AV1, mime: 'video/mp4; codecs="av01.0.08M.08"', enablesWebm: true }),
]);

/** Frozen registry of W3C MediaCapabilities audio codec probes. */
export const AUDIO_CODEC_PROBES: readonly AudioCodecProbeDescriptor[] = Object.freeze([
  Object.freeze({ codec: JELLYFIN_AUDIO_CODEC.AAC, mime: 'audio/mp4; codecs="mp4a.40.2"' }),
  Object.freeze({ codec: JELLYFIN_AUDIO_CODEC.OPUS, mime: 'audio/webm; codecs="opus"' }),
  Object.freeze({ codec: JELLYFIN_AUDIO_CODEC.FLAC, mime: 'audio/flac' }),
  Object.freeze({ codec: JELLYFIN_AUDIO_CODEC.AC3, mime: 'audio/mp4; codecs="ac-3"' }),
  Object.freeze({ codec: JELLYFIN_AUDIO_CODEC.EAC3, mime: 'audio/mp4; codecs="ec-3"' }),
]);

/** Probe MIME string for HEVC Main10 HDR10 decoding support. */
export const HDR10_PROBE_MIME = 'video/mp4; codecs="hev1.2.4.L153.B0"';

/** Frozen registry of subtitle profile rules for probed browser device profiles. */
export const PROBED_SUBTITLE_RULES: readonly SubtitleProfileRule[] = Object.freeze([
  Object.freeze({ format: JELLYFIN_SUBTITLE_FORMAT.VTT, method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ format: JELLYFIN_SUBTITLE_FORMAT.SRT, method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ format: JELLYFIN_SUBTITLE_FORMAT.ASS, method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL, fallbackWithoutWasm: JELLYFIN_SUBTITLE_METHOD.ENCODE }),
  Object.freeze({ format: JELLYFIN_SUBTITLE_FORMAT.SSA, method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL, fallbackWithoutWasm: JELLYFIN_SUBTITLE_METHOD.ENCODE }),
  Object.freeze({ format: JELLYFIN_SUBTITLE_FORMAT.PGSSUB, method: JELLYFIN_SUBTITLE_METHOD.ENCODE }),
]);

/** Frozen subtitle profile list for static Jellyfin device capability declarations. */
export const CAPABILITY_SUBTITLE_PROFILES: readonly { readonly Format: string; readonly Method: JellyfinSubtitleMethod }[] = Object.freeze([
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.VTT, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.SRT, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.SUBRIP, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.ASS, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.SSA, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.PGSSUB, Method: JELLYFIN_SUBTITLE_METHOD.DROP }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.DVDSUB, Method: JELLYFIN_SUBTITLE_METHOD.DROP }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.SUB, Method: JELLYFIN_SUBTITLE_METHOD.DROP }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.DVBSUB, Method: JELLYFIN_SUBTITLE_METHOD.DROP }),
]);
