import type {
  JELLYFIN_AUDIO_CODEC,
  JELLYFIN_SUBTITLE_FORMAT,
  JELLYFIN_SUBTITLE_METHOD,
  JELLYFIN_VIDEO_CODEC,
} from './mediaTokens.ts';

/** Supported Jellyfin subtitle delivery methods. */
export type JellyfinSubtitleMethod =
  (typeof JELLYFIN_SUBTITLE_METHOD)[keyof typeof JELLYFIN_SUBTITLE_METHOD];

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

/** Static Jellyfin device capability subtitle profile entry. */
export interface JellyfinSubtitleProfileEntry {
  readonly Format: string;
  readonly Method: JellyfinSubtitleMethod;
}
