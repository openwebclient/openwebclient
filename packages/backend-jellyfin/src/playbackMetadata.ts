import { fetchJellyfinSkipSegments } from './skipSegments.ts';

export { fetchJellyfinSkipSegments };

/** Minimal Jellyfin media stream descriptor returned inside `MediaSources[].MediaStreams`. */
export interface JellyfinMediaStream {
  readonly Type?: string;
  readonly Codec?: string;
  readonly Language?: string;
  readonly DisplayTitle?: string;
  readonly Index?: number;
  readonly DeliveryUrl?: string;
  readonly IsDefault?: boolean;
  readonly Path?: string;
}

/** Minimal Jellyfin `MediaSources[0]` descriptor returned by `/Items/{id}/PlaybackInfo`. */
export interface JellyfinMediaSource {
  readonly Id?: string;
  readonly Container?: string;
  readonly SupportsDirectPlay?: boolean;
  readonly SupportsDirectStream?: boolean;
  readonly TranscodingUrl?: string;
  readonly TranscodeReasons?: ReadonlyArray<string>;
  readonly MediaStreams?: ReadonlyArray<JellyfinMediaStream>;
}

/** Extracted Direct Play / transcode diagnostics surfaced in `<sbc-qos-hud>`. */
export interface DirectPlayDiagnostics {
  readonly playMethod: 'DirectPlay' | 'DirectStream' | 'Transcode';
  readonly transcodeReasons: string[];
  readonly container: string | undefined;
  readonly videoCodec: string | undefined;
  readonly audioCodec: string | undefined;
}

/** Extracted anime ASS/SSA subtitle stream URL and embedded font attachment URLs for JASSUB. */
export interface JellyfinSubtitleAssets {
  readonly assSubtitleUrl: string | null;
  readonly fontAttachmentUrls: string[];
}

const FONT_EXT_RE = /\.(ttf|otf|woff|woff2|ttc)$/i;

const buildAbsoluteUrl = (origin: string, maybeRelative: string): string => {
  if (/^https?:\/\//i.test(maybeRelative)) return maybeRelative;
  return `${origin}${maybeRelative.startsWith('/') ? '' : '/'}${maybeRelative}`;
};

const parseTranscodeUrlReasons = (transcodingUrl: string): string[] => {
  try {
    const parsed = new URL(transcodingUrl, 'http://localhost');
    const raw = parsed.searchParams.get('TranscodeReasons') ?? '';
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  } catch {
    return [];
  }
};

export const extractDirectPlayDiagnostics = (
  source: JellyfinMediaSource,
  streams: ReadonlyArray<JellyfinMediaStream>,
): DirectPlayDiagnostics => {
  const playMethod = source.SupportsDirectPlay
    ? 'DirectPlay'
    : source.SupportsDirectStream
      ? 'DirectStream'
      : 'Transcode';

  const reasons = new Set<string>(source.TranscodeReasons ?? []);
  if (source.TranscodingUrl) {
    for (const token of parseTranscodeUrlReasons(source.TranscodingUrl)) {
      reasons.add(token);
    }
  }

  const videoStream = streams.find((s) => s.Type === 'Video');
  const audioStream = streams.find((s) => s.Type === 'Audio' && s.IsDefault)
    ?? streams.find((s) => s.Type === 'Audio');

  return {
    playMethod,
    transcodeReasons: Array.from(reasons),
    container: source.Container,
    videoCodec: videoStream?.Codec,
    audioCodec: audioStream?.Codec,
  };
};

export const extractJellyfinSubtitleAssets = (
  origin: string,
  itemId: string,
  mediaSourceId: string,
  streams: ReadonlyArray<JellyfinMediaStream>,
  selectedSubtitleIndex?: number,
): JellyfinSubtitleAssets => {
  const subtitles = streams.filter((s) => s.Type === 'Subtitle');
  const preferred = selectedSubtitleIndex !== undefined
    ? subtitles.find((s) => s.Index === selectedSubtitleIndex)
    : subtitles.find((s) => s.IsDefault) ?? subtitles[0];

  const codec = String(preferred?.Codec || '').toLowerCase();
  const isAss = codec === 'ass' || codec === 'ssa';
  let assSubtitleUrl: string | null = null;

  if (preferred && isAss) {
    assSubtitleUrl = preferred.DeliveryUrl
      ? buildAbsoluteUrl(origin, preferred.DeliveryUrl)
      : `${origin}/Videos/${encodeURIComponent(itemId)}/${encodeURIComponent(mediaSourceId)}/Subtitles/${String(preferred.Index ?? 0)}/Stream.${codec}`;
  }

  const fontAttachmentUrls = streams
    .filter((s) => s.Type === 'Attachment' || FONT_EXT_RE.test(String(s.Path || s.DeliveryUrl || '')))
    .map((s) => (s.DeliveryUrl ? buildAbsoluteUrl(origin, s.DeliveryUrl) : null))
    .filter((u): u is string => Boolean(u));

  return { assSubtitleUrl, fontAttachmentUrls };
};
