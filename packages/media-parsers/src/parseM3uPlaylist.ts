import { isHttpUrl } from '@openwebclient/data-types';

/** Parsed IPTV channel entry extracted from an `#EXTM3U` / `#EXTINF` playlist. */
export interface M3uChannelEntry {
  id: string;
  title: string;
  streamUrl: string;
  group?: string;
  logoUrl?: string;
}

const ATTR_RE = /([a-zA-Z0-9_-]+)="([^"]*)"/g;

const parseExtinfAttributes = (headerLine: string): Record<string, string> => {
  const attrs: Record<string, string> = {};
  for (const match of headerLine.matchAll(ATTR_RE)) {
    const key = match[1]?.toLowerCase();
    if (key) attrs[key] = match[2] ?? '';
  }
  return attrs;
};

/**
 * Parses an `#EXTM3U` / `#EXTINF` IPTV playlist into normalized channel entries.
 * Filters out unsafe schemes and caps results to keep UI rendering fast on large lists.
 */
export const parseM3uPlaylist = (
  rawText: string,
  { maxChannels = 60, httpsOnly = false }: { maxChannels?: number; httpsOnly?: boolean } = {},
): M3uChannelEntry[] => {
  if (typeof rawText !== 'string' || !rawText.trim()) return [];

  const lines = rawText.split(/\r?\n/);
  const channels: M3uChannelEntry[] = [];
  let pendingTitle = '';
  let pendingAttrs: Record<string, string> = {};

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      pendingAttrs = parseExtinfAttributes(line);
      const commaIdx = line.indexOf(',');
      pendingTitle = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
      continue;
    }

    if (line.startsWith('#')) continue;
    if (!isHttpUrl(line)) {
      pendingTitle = '';
      pendingAttrs = {};
      continue;
    }
    if (httpsOnly && !/^https:\/\//i.test(line)) {
      pendingTitle = '';
      pendingAttrs = {};
      continue;
    }

    const idx = channels.length + 1;
    const title = pendingTitle || pendingAttrs['tvg-name'] || `IPTV Channel ${idx}`;
    const group = pendingAttrs['group-title'];
    const logoUrl = pendingAttrs['tvg-logo'];
    channels.push({
      id: pendingAttrs['tvg-id'] || `iptv-${idx}`,
      title,
      streamUrl: line,
      ...(group ? { group } : {}),
      ...(logoUrl ? { logoUrl } : {}),
    });

    pendingTitle = '';
    pendingAttrs = {};
    if (channels.length >= maxChannels) break;
  }

  return channels;
};
