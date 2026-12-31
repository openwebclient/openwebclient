import { fetchJellyfinSkipSegments } from './skipSegments.ts';
import {
  IMAGE_SUBTITLE_CODECS,
  appendApiKey,
  buildAbsoluteUrl,
  buildJellyfinSubtitleFallbackUrls,
  isImageSubtitleCodec,
} from './subtitleDeliveryUrls.ts';

export { buildJellyfinSubtitleFallbackUrls, fetchJellyfinSkipSegments, isImageSubtitleCodec };

/** Minimal Jellyfin media stream descriptor returned inside `MediaSources[].MediaStreams`. */
export interface JellyfinMediaStream {
  readonly Type?: string; readonly Codec?: string; readonly Language?: string;
  readonly DisplayTitle?: string; readonly Index?: number; readonly DeliveryUrl?: string;
  readonly DeliveryMethod?: string; readonly Channels?: number; readonly IsDefault?: boolean; readonly Path?: string;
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

/** Extracted anime ASS/SSA or WebVTT subtitle stream URLs and embedded font attachment URLs. */
export interface JellyfinSubtitleAssets {
  readonly assSubtitleUrl: string | null;
  readonly subtitlesUrl: string | null;
  readonly fallbackUrls: ReadonlyArray<string>;
  readonly requiresServerBurnIn: boolean;
  readonly fontAttachmentUrls: string[];
}

const FONT_EXT_RE = /\.(ttf|otf|woff|woff2|ttc)$/i;
const TEXT_SUBTITLE_CODECS = new Set(['srt', 'subrip', 'vtt', 'webvtt', 'mov_text', 'ttml', 'smi']);

const parseTranscodeUrlReasons = (transcodingUrl: string): string[] => {
  try {
    const parsed = new URL(transcodingUrl, 'http://localhost');
    const raw = parsed.searchParams.get('TranscodeReasons') ?? '';
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  } catch {
    return [];
  }
};

export const extractDirectPlayDiagnostics = (source: JellyfinMediaSource, streams: ReadonlyArray<JellyfinMediaStream>): DirectPlayDiagnostics => {
  const playMethod = source.SupportsDirectPlay ? 'DirectPlay' : source.SupportsDirectStream ? 'DirectStream' : 'Transcode';
  const reasons = new Set<string>(source.TranscodeReasons ?? []);
  if (source.TranscodingUrl) for (const token of parseTranscodeUrlReasons(source.TranscodingUrl)) reasons.add(token);

  const videoStream = streams.find((s) => s.Type === 'Video');
  const audioStream = streams.find((s) => s.Type === 'Audio' && s.IsDefault) ?? streams.find((s) => s.Type === 'Audio');
  return { playMethod, transcodeReasons: Array.from(reasons), container: source.Container, videoCodec: videoStream?.Codec, audioCodec: audioStream?.Codec };
};

export const detectServerBurnedInSubtitleIndex = (
  source: JellyfinMediaSource,
  streams: ReadonlyArray<JellyfinMediaStream>,
): number | null => {
  if (source.TranscodingUrl) {
    try {
      const parsed = new URL(source.TranscodingUrl, 'http://localhost');
      const method = (parsed.searchParams.get('SubtitleMethod') ?? '').toLowerCase();
      const idxRaw = parsed.searchParams.get('SubtitleStreamIndex');
      if (method === 'encode' && idxRaw !== null) {
        const idx = Number(idxRaw);
        if (Number.isFinite(idx) && idx >= 0) return idx;
      }
    } catch { return null; }
  }

  const encoded = streams.find((s) => s.Type === 'Subtitle' && s.DeliveryMethod?.toLowerCase() === 'encode' && typeof s.Index === 'number');
  return encoded?.Index ?? null;
};

export const extractJellyfinSubtitleAssets = (
  origin: string,
  itemId: string,
  mediaSourceId: string,
  streams: ReadonlyArray<JellyfinMediaStream>,
  selectedSubtitleIndex?: number,
  accessToken?: string | null,
): JellyfinSubtitleAssets => {
  const fontAttachmentUrls = streams
    .filter((s) => s.Type === 'Attachment' || FONT_EXT_RE.test(String(s.Path || s.DeliveryUrl || '')))
    .map((s) => (s.DeliveryUrl ? appendApiKey(buildAbsoluteUrl(origin, s.DeliveryUrl), accessToken) : null))
    .filter((u): u is string => Boolean(u));

  if (selectedSubtitleIndex === -1) {
    return { assSubtitleUrl: null, subtitlesUrl: null, fallbackUrls: [], requiresServerBurnIn: false, fontAttachmentUrls };
  }

  const subtitles = streams.filter((s) => s.Type === 'Subtitle');
  const textSubtitles = subtitles.filter((s) => !IMAGE_SUBTITLE_CODECS.has(String(s.Codec || '').toLowerCase()));
  const preferred = selectedSubtitleIndex !== undefined
    ? subtitles.find((s) => s.Index === selectedSubtitleIndex)
    : textSubtitles.find((s) => s.IsDefault) ?? textSubtitles[0];

  const codec = String(preferred?.Codec || '').toLowerCase();
  const isAss = codec === 'ass' || codec === 'ssa';
  const isText = TEXT_SUBTITLE_CODECS.has(codec);
  let assSubtitleUrl: string | null = null;
  let subtitlesUrl: string | null = null;

  if (preferred && isAss) {
    const rawAssUrl = preferred.DeliveryUrl
      ? buildAbsoluteUrl(origin, preferred.DeliveryUrl)
      : `${origin}/Videos/${encodeURIComponent(itemId)}/${encodeURIComponent(mediaSourceId)}/Subtitles/${String(preferred.Index ?? 0)}/Stream.${codec}`;
    assSubtitleUrl = appendApiKey(rawAssUrl, accessToken);
  } else if (preferred && isText) {
    const rawVttUrl = `${origin}/Videos/${encodeURIComponent(itemId)}/${encodeURIComponent(mediaSourceId)}/Subtitles/${String(preferred.Index ?? 0)}/0/Stream.vtt`;
    subtitlesUrl = appendApiKey(rawVttUrl, accessToken);
  }

  const requiresServerBurnIn = Boolean(preferred && isImageSubtitleCodec(preferred.Codec));
  const fallbackUrls = preferred && !requiresServerBurnIn
    ? buildJellyfinSubtitleFallbackUrls(origin, itemId, mediaSourceId, preferred, accessToken)
    : [];

  return { assSubtitleUrl, subtitlesUrl, fallbackUrls, requiresServerBurnIn, fontAttachmentUrls };
};
