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

/** Frozen atomic Jellyfin container tokens for DirectPlay and Transcoding profiles. */
export const JELLYFIN_MEDIA_CONTAINER = /*#__PURE__*/ Object.freeze({
  MP4: 'mp4',
  M4V: 'm4v',
  MOV: 'mov',
  WEBM: 'webm',
  MP3: 'mp3',
  AAC: 'aac',
  M4A: 'm4a',
  FLAC: 'flac',
  OGG: 'ogg',
  TS: 'ts',
} as const);

/** Frozen container list for probed browser video DirectPlay profiles. */
export const DIRECT_PLAY_VIDEO_CONTAINERS = /*#__PURE__*/ Object.freeze([
  JELLYFIN_MEDIA_CONTAINER.MP4,
  JELLYFIN_MEDIA_CONTAINER.M4V,
  JELLYFIN_MEDIA_CONTAINER.MOV,
] as const);

/** Frozen container list for probed browser audio DirectPlay profiles. */
export const AUDIO_DIRECT_CONTAINERS = /*#__PURE__*/ Object.freeze([
  JELLYFIN_MEDIA_CONTAINER.MP3,
  JELLYFIN_MEDIA_CONTAINER.AAC,
  JELLYFIN_MEDIA_CONTAINER.M4A,
  JELLYFIN_MEDIA_CONTAINER.FLAC,
  JELLYFIN_MEDIA_CONTAINER.OGG,
  JELLYFIN_MEDIA_CONTAINER.WEBM,
] as const);

/** Frozen container list for static Jellyfin video capability declarations. */
export const CAPABILITIES_VIDEO_CONTAINERS = /*#__PURE__*/ Object.freeze([
  JELLYFIN_MEDIA_CONTAINER.MP4,
  JELLYFIN_MEDIA_CONTAINER.M4V,
  JELLYFIN_MEDIA_CONTAINER.WEBM,
] as const);

/** Frozen container list for static Jellyfin audio capability declarations. */
export const CAPABILITIES_AUDIO_CONTAINERS = /*#__PURE__*/ Object.freeze([
  JELLYFIN_MEDIA_CONTAINER.MP3,
  JELLYFIN_MEDIA_CONTAINER.FLAC,
  JELLYFIN_MEDIA_CONTAINER.OGG,
  JELLYFIN_MEDIA_CONTAINER.AAC,
] as const);
