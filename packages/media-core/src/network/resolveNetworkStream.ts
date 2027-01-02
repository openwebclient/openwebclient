import { stripHttpUrlScheme } from '@openwebclient/data-types';
import { parseYouTubeUrl } from '@openwebclient/media-parsers/youtube';
import {
  GATEWAY_ONLY_PROTOCOLS,
  LIVE_HINT_PROTOCOLS,
  SUPPORTED_VLC_PROTOCOLS,
  buildGatewayPlaybackUrl,
  detectHttpFormat,
  extractScheme,
  resolveSupportedVlcProtocol,
} from './protocolHelpers.ts';
import type { ParsedNetworkStream, ResolveNetworkStreamOptions } from './types.ts';

export { SUPPORTED_VLC_PROTOCOLS };

const UNSAFE_SCHEME_RE = /^(?:javascript|data|vbscript|file):/i;

/**
 * Classifies and resolves any VLC network stream URL (`http`, `https`, `rtsp`, `rtmp`, `srt`,
 * `rtp`, `udp`, `mms`, `smb`, `ftp`, `sftp`, `nfs`, `icy`, `shout`) or YouTube URL into an
 * executable browser playback plan (`shaka-adaptive`, `native-html5`, or `remux-gateway`).
 */
export const resolveNetworkStream = (
  rawUrl: string,
  options: ResolveNetworkStreamOptions = {},
): ParsedNetworkStream => {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) throw new TypeError('resolveNetworkStream: stream URL must be a non-empty string.');
  if (UNSAFE_SCHEME_RE.test(trimmed)) throw new TypeError('resolveNetworkStream: unsafe URL scheme is not allowed.');

  const scheme = extractScheme(trimmed);
  const protocol = resolveSupportedVlcProtocol(scheme);
  if (!protocol) {
    throw new TypeError(
      `resolveNetworkStream: unsupported protocol "${scheme || 'unknown'}". Expected an HTTP(S), YouTube, or VLC network URL.`,
    );
  }

  const vlcFallbackUrl = `vlc://${stripHttpUrlScheme(trimmed)}`;

  if (protocol === 'blob') {
    return {
      rawUrl: trimmed, protocol, strategy: 'native-html5', format: 'direct',
      playableUrl: trimmed, isLive: false, requiresGateway: false, gatewayGuidance: null,
      vlcFallbackUrl, youtube: null,
    };
  }

  const youtube = parseYouTubeUrl(trimmed, {
    ...(options.autoplay !== undefined ? { autoplay: options.autoplay } : {}),
    ...(options.origin !== undefined ? { origin: options.origin } : {}),
  });
  if (youtube) {
    const gateway = options.streamGatewayUrl?.trim() || '';
    const playableUrl = gateway ? buildGatewayPlaybackUrl(gateway, youtube.canonicalUrl) : null;
    return {
      rawUrl: trimmed, protocol, strategy: 'remux-gateway', format: 'hls',
      playableUrl, isLive: youtube.isLive, requiresGateway: !playableUrl,
      gatewayGuidance: playableUrl
        ? null
        : 'Third-party iframe embeds are disabled so OpenClient controls always own playback. Browsers cannot play YouTube watch pages directly inside <video>; configure a Stream Gateway URL (e.g., local FFmpeg/MediaMTX HLS proxy), paste a direct .m3u8/.mpd/.mp4 URL, or drop a local video file on Open Media.',
      vlcFallbackUrl, youtube,
    };
  }

  if (protocol === 'icy' || protocol === 'shout') {
    return {
      rawUrl: trimmed, protocol, strategy: 'native-html5', format: 'direct',
      playableUrl: trimmed.replace(/^(?:icy|shout):\/\//i, 'http://'),
      isLive: true, requiresGateway: false, gatewayGuidance: null, vlcFallbackUrl, youtube: null,
    };
  }

  if (GATEWAY_ONLY_PROTOCOLS.has(protocol)) {
    const gateway = options.streamGatewayUrl?.trim() || '';
    const playableUrl = gateway ? buildGatewayPlaybackUrl(gateway, trimmed) : null;
    return {
      rawUrl: trimmed, protocol, strategy: 'remux-gateway', format: 'hls',
      playableUrl, isLive: LIVE_HINT_PROTOCOLS.has(protocol), requiresGateway: !playableUrl,
      gatewayGuidance: playableUrl
        ? null
        : `Browsers cannot open raw ${protocol}:// sockets directly. Configure streamGatewayUrl (e.g., MediaMTX or FFmpeg HLS remux proxy) or open via VLC handoff.`,
      vlcFallbackUrl, youtube: null,
    };
  }

  const detected = detectHttpFormat(trimmed);
  return {
    rawUrl: trimmed, protocol,
    strategy: detected.adaptive ? 'shaka-adaptive' : 'native-html5',
    format: detected.format, playableUrl: trimmed,
    isLive: detected.format === 'hls' && /live/i.test(trimmed),
    requiresGateway: false, gatewayGuidance: null, vlcFallbackUrl, youtube: null,
  };
};
