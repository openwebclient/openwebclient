import type { YouTubeEmbedDescriptor } from '@openwebclient/media-parsers/youtube';
import type { StreamAdapterLike } from '../types/index.ts';

export type { YouTubeEmbedDescriptor };

/**
 * Network URL schemes accepted by VLC and handled by the universal network stream resolver.
 */
export type VlcNetworkProtocol =
  | 'http'
  | 'https'
  | 'blob'
  | 'rtsp'
  | 'rtsps'
  | 'rtmp'
  | 'rtmps'
  | 'rtmpe'
  | 'rtmpt'
  | 'srt'
  | 'rtp'
  | 'udp'
  | 'mms'
  | 'mmsh'
  | 'mmst'
  | 'smb'
  | 'ftp'
  | 'ftps'
  | 'sftp'
  | 'nfs'
  | 'icy'
  | 'shout';

/**
 * Transport strategy chosen by `resolveNetworkStream` based on protocol and browser capability.
 */
export type NetworkPlaybackStrategy =
  | 'shaka-adaptive'
  | 'native-html5'
  | 'remux-gateway';

/**
 * Normalized resolution result for any VLC network URL or YouTube link.
 */
export interface ParsedNetworkStream {
  rawUrl: string;
  protocol: VlcNetworkProtocol;
  strategy: NetworkPlaybackStrategy;
  format: 'hls' | 'dash' | 'smooth' | 'direct' | 'youtube';
  playableUrl: string | null;
  isLive: boolean;
  requiresGateway: boolean;
  gatewayGuidance: string | null;
  vlcFallbackUrl: string;
  youtube: YouTubeEmbedDescriptor | null;
}

/**
 * Optional configuration controlling YouTube embed flags and remux gateway rewriting for non-HTTP VLC streams.
 */
export interface ResolveNetworkStreamOptions {
  /**
   * Optional HTTP(S) HLS/DASH remux gateway template (e.g. MediaMTX or FFmpeg proxy).
   * Supports `{url}` placeholder or appends `?source=<encodedUrl>` automatically.
   */
  streamGatewayUrl?: string | null;
  autoplay?: boolean;
  origin?: string | null;
}

/**
 * Minimal structural iframe surface required by `createYouTubeEmbedAdapter` (SSR/DOM-harness safe).
 */
export interface IframeElementLike {
  src: string;
  style?: { display?: string };
  contentWindow?: { postMessage(message: string, targetOrigin: string): void } | null;
}

/**
 * `StreamAdapterLike` extension exposing transport commands forwarded to a YouTube IFrame embed.
 */
export interface YouTubeEmbedAdapter extends StreamAdapterLike {
  readonly engine: 'youtube-embed';
  readonly videoId: string;
  readonly embedUrl: string;
  play(): void;
  pause(): void;
  seekTo(seconds: number): void;
  mute(): void;
  unMute(): void;
  setPlaybackRate(rate: number): void;
}
