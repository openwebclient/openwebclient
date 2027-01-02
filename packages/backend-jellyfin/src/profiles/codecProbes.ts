import { JELLYFIN_AUDIO_CODEC, JELLYFIN_VIDEO_CODEC } from './mediaTokens.ts';
import type { AudioCodecProbeDescriptor, VideoCodecProbeDescriptor } from './types.ts';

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
