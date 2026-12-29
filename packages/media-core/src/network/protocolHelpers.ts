import type { VlcNetworkProtocol } from './types.ts';

/** All network URL schemes accepted by VLC and normalized by the OpenClient player. */
export const SUPPORTED_VLC_PROTOCOLS: ReadonlySet<VlcNetworkProtocol> = new Set<VlcNetworkProtocol>([
  'http', 'https', 'blob', 'rtsp', 'rtsps', 'rtmp', 'rtmps', 'rtmpe', 'rtmpt',
  'srt', 'rtp', 'udp', 'mms', 'mmsh', 'mmst',
  'smb', 'ftp', 'ftps', 'sftp', 'nfs', 'icy', 'shout',
]);

export const GATEWAY_ONLY_PROTOCOLS: ReadonlySet<VlcNetworkProtocol> = new Set<VlcNetworkProtocol>([
  'rtsp', 'rtsps', 'rtmp', 'rtmps', 'rtmpe', 'rtmpt',
  'srt', 'rtp', 'udp', 'mms', 'mmsh', 'mmst',
  'smb', 'ftp', 'ftps', 'sftp', 'nfs',
]);

export const LIVE_HINT_PROTOCOLS: ReadonlySet<VlcNetworkProtocol> = new Set<VlcNetworkProtocol>([
  'rtsp', 'rtsps', 'rtmp', 'rtmps', 'rtmpe', 'rtmpt',
  'srt', 'rtp', 'udp', 'mms', 'mmsh', 'mmst', 'icy', 'shout',
]);

/** Resolves a lowercased URL scheme string into a typed `VlcNetworkProtocol` or `null`. */
export const resolveSupportedVlcProtocol = (scheme: string): VlcNetworkProtocol | null => {
  for (const proto of SUPPORTED_VLC_PROTOCOLS) {
    if (proto === scheme) return proto;
  }
  return null;
};

/** Extracts the lowercased URL scheme prefix from a network stream string. */
export const extractScheme = (raw: string): string => {
  if (/^blob:/i.test(raw)) return 'blob';
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//.exec(raw);
  return match?.[1]?.toLowerCase() ?? '';
};

/** Expands a remux gateway URL template with the encoded upstream stream URL. */
export const buildGatewayPlaybackUrl = (gatewayTemplate: string, sourceUrl: string): string => {
  const trimmed = gatewayTemplate.trim();
  const encoded = encodeURIComponent(sourceUrl);
  if (trimmed.includes('{url}')) return trimmed.replace(/\{url\}/g, encoded);
  const sep = trimmed.includes('?') ? '&' : '?';
  return `${trimmed}${sep}source=${encoded}`;
};

/** Classifies HTTP(S) stream URLs by manifest extension for adaptive vs native playback. */
export const detectHttpFormat = (url: string): { format: 'hls' | 'dash' | 'smooth' | 'direct'; adaptive: boolean } => {
  if (/\.m3u8?(?:$|[?#])/i.test(url)) return { format: 'hls', adaptive: true };
  if (/\.mpd(?:$|[?#])/i.test(url)) return { format: 'dash', adaptive: true };
  if (/\.ism(?:\/manifest|c)?(?:$|[?#])/i.test(url)) return { format: 'smooth', adaptive: true };
  return { format: 'direct', adaptive: false };
};
