import { AUDIO_CODEC_PROBES, HDR10_PROBE_MIME, VIDEO_CODEC_PROBES } from './profiles/codecProbes.ts';
import {
  AUDIO_DIRECT_CONTAINERS,
  DIRECT_PLAY_VIDEO_CONTAINERS,
  JELLYFIN_AUDIO_CODEC,
  JELLYFIN_MEDIA_CONTAINER,
  JELLYFIN_PROFILE_MEDIA_TYPE,
  JELLYFIN_TRANSCODE_PROTOCOL,
  JELLYFIN_VIDEO_CODEC,
} from './profiles/mediaTokens.ts';
import { PROBED_SUBTITLE_RULES } from './profiles/subtitleProfiles.ts';
import type { JellyfinSubtitleMethod } from './profiles/types.ts';

/** Structural subset of W3C `navigator.mediaCapabilities` for codec decoding probes. */
export interface MediaCapabilitiesLike {
  decodingInfo(config: {
    type: 'file' | 'media-source';
    video?: { contentType: string; width: number; height: number; bitrate: number; framerate: number };
    audio?: { contentType: string; channels?: string; bitrate?: number };
  }): Promise<{ supported: boolean; smooth?: boolean; powerEfficient?: boolean }>;
}

/** Synthesized Jellyfin `DeviceProfile` reflecting probed browser DirectPlay and codec support. */
export interface JellyfinProbedDeviceProfile {
  readonly Name: string;
  readonly MaxStreamingBitrate: number;
  readonly DirectPlayProfiles: ReadonlyArray<{
    Container: string;
    Type: 'Video' | 'Audio';
    VideoCodec?: string;
    AudioCodec?: string;
  }>;
  readonly TranscodingProfiles: ReadonlyArray<{
    Container: string;
    Type: 'Video' | 'Audio';
    VideoCodec?: string;
    AudioCodec: string;
    Protocol: 'hls' | 'http';
  }>;
  readonly SubtitleProfiles: ReadonlyArray<{ Format: string; Method: JellyfinSubtitleMethod }>;
  readonly SupportedCodecs: {
    readonly video: ReadonlyArray<string>;
    readonly audio: ReadonlyArray<string>;
    readonly hdr10: boolean;
  };
}

const createMimeProber = (
  mediaCapabilities: MediaCapabilitiesLike | null,
  canPlayType: ((mime: string) => string) | null,
) => async (kind: 'video' | 'audio', mime: string): Promise<boolean> => {
  if (mediaCapabilities) {
    try {
      const res = await mediaCapabilities.decodingInfo(
        kind === 'video'
          ? { type: 'media-source', video: { contentType: mime, width: 1920, height: 1080, bitrate: 8_000_000, framerate: 30 } }
          : { type: 'media-source', audio: { contentType: mime, channels: '2', bitrate: 192_000 } },
      );
      return Boolean(res.supported);
    } catch {
      return false;
    }
  }
  if (canPlayType) {
    const support = canPlayType(mime);
    return support === 'probably' || support === 'maybe';
  }
  return mime.includes('avc1') || mime.includes('mp4a');
};

/**
 * Dynamically probes browser/TV codecs using W3C `MediaCapabilities.decodingInfo()`
 * (with `canPlayType` fallback) to synthesize an accurate Jellyfin `DeviceProfile`.
 */
export const probeBrowserDeviceProfile = async (options: {
  name?: string;
  maxStreamingBitrate?: number;
  mediaCapabilities?: MediaCapabilitiesLike | null;
  canPlayType?: ((mime: string) => string) | null;
  supportsLibassWasm?: boolean;
} = {}): Promise<JellyfinProbedDeviceProfile> => {
  const {
    name = 'OpenClient Browser',
    maxStreamingBitrate = 40_000_000,
    mediaCapabilities = null,
    canPlayType = null,
    supportsLibassWasm = true,
  } = options;

  const probeMime = createMimeProber(mediaCapabilities, canPlayType);
  const video: string[] = [];
  for (const p of VIDEO_CODEC_PROBES) {
    if (await probeMime('video', p.mime)) video.push(p.codec);
  }
  if (video.length === 0) video.push(JELLYFIN_VIDEO_CODEC.H264);

  const audio: string[] = [];
  for (const p of AUDIO_CODEC_PROBES) {
    if (await probeMime('audio', p.mime)) audio.push(p.codec);
  }
  if (audio.length === 0) audio.push(JELLYFIN_AUDIO_CODEC.AAC);

  const hdr10 = await probeMime('video', HDR10_PROBE_MIME);
  const videoCsv = video.join(',');
  const audioCsv = audio.join(',');
  const supportsWebm = VIDEO_CODEC_PROBES.some((p) => p.enablesWebm && video.includes(p.codec));

  return Object.freeze({
    Name: name,
    MaxStreamingBitrate: maxStreamingBitrate,
    DirectPlayProfiles: [
      { Container: DIRECT_PLAY_VIDEO_CONTAINERS.join(','), Type: JELLYFIN_PROFILE_MEDIA_TYPE.VIDEO, VideoCodec: videoCsv, AudioCodec: audioCsv },
      ...(supportsWebm
        ? [{ Container: JELLYFIN_MEDIA_CONTAINER.WEBM, Type: JELLYFIN_PROFILE_MEDIA_TYPE.VIDEO, VideoCodec: videoCsv, AudioCodec: audioCsv }]
        : []),
      { Container: AUDIO_DIRECT_CONTAINERS.join(','), Type: JELLYFIN_PROFILE_MEDIA_TYPE.AUDIO, AudioCodec: audioCsv },
    ],
    TranscodingProfiles: [
      {
        Container: JELLYFIN_MEDIA_CONTAINER.MP4,
        Type: JELLYFIN_PROFILE_MEDIA_TYPE.VIDEO,
        VideoCodec: video.includes(JELLYFIN_VIDEO_CODEC.HEVC) ? `${JELLYFIN_VIDEO_CODEC.HEVC},${JELLYFIN_VIDEO_CODEC.H264}` : JELLYFIN_VIDEO_CODEC.H264,
        AudioCodec: JELLYFIN_AUDIO_CODEC.AAC,
        Protocol: JELLYFIN_TRANSCODE_PROTOCOL.HLS,
      },
      {
        Container: JELLYFIN_MEDIA_CONTAINER.MP3,
        Type: JELLYFIN_PROFILE_MEDIA_TYPE.AUDIO,
        AudioCodec: JELLYFIN_AUDIO_CODEC.MP3,
        Protocol: JELLYFIN_TRANSCODE_PROTOCOL.HTTP,
      },
    ],
    SubtitleProfiles: PROBED_SUBTITLE_RULES.map((rule) => ({
      Format: rule.format,
      Method: supportsLibassWasm ? rule.method : (rule.fallbackWithoutWasm ?? rule.method),
    })),
    SupportedCodecs: { video, audio, hdr10 },
  });
};
