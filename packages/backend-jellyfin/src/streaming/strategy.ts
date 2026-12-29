import { createPlaybackSourceDescriptor, type L0PlaybackProtocol, type L0SubtitleDescriptor, type L0TrickplayDescriptor, type PlaybackSourceDescriptor } from '@openwebclient/backend-contract/l0';
import { extractDirectPlayDiagnostics, extractJellyfinSubtitleAssets, type JellyfinMediaSource, type JellyfinMediaStream } from '../playbackMetadata.ts';

/** Normalized audio or subtitle track descriptor returned by `selectPlaybackStrategy`. */
export interface PlaybackTrackDescriptor {
  readonly index: number;
  readonly language: string;
  readonly displayTitle: string;
  readonly codec?: string;
  readonly isDefault: boolean;
  readonly isExternal?: boolean;
  readonly deliveryUrl?: string;
  readonly label: string;
}

/** Input parameters for negotiating Direct Play vs. HLS transcode playback strategy. */
export interface SelectPlaybackStrategyInput {
  readonly origin: string;
  readonly itemId: string;
  readonly mediaSources?: ReadonlyArray<JellyfinMediaSource>;
  readonly source?: JellyfinMediaSource;
  readonly preferredMediaSourceId?: string;
  readonly playSessionId?: string | null;
  readonly accessToken?: string | null;
  readonly authHeader?: string;
  readonly subtitleStreamIndex?: number;
  readonly trickplay?: L0TrickplayDescriptor | null;
}

/** Negotiated playback strategy with stream URL, HTTP headers, tracks, and L0 `PlaybackSourceDescriptor`. */
export interface PlaybackStrategyResult {
  readonly itemId: string;
  readonly mediaSourceId: string;
  readonly playSessionId: string | null;
  readonly playMethod: 'DirectPlay' | 'DirectStream' | 'Transcode';
  readonly format: 'direct' | 'hls';
  readonly streamUrl: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly container: string | undefined;
  readonly videoCodec: string | undefined;
  readonly audioCodec: string | undefined;
  readonly transcodeReasons: string[];
  readonly audioTracks: PlaybackTrackDescriptor[];
  readonly subtitleTracks: PlaybackTrackDescriptor[];
  readonly assSubtitleUrl: string | null;
  readonly fontAttachmentUrls: string[];
  readonly sourceDescriptor: PlaybackSourceDescriptor;
}

const chooseMediaSource = (input: SelectPlaybackStrategyInput): JellyfinMediaSource => {
  if (input.source) return input.source;
  const list = input.mediaSources ?? [];
  if (input.preferredMediaSourceId) {
    const matched = list.find((s) => s.Id === input.preferredMediaSourceId);
    if (matched) return matched;
  }
  return list.find((s) => s.SupportsDirectPlay) ?? list.find((s) => s.SupportsDirectStream) ?? list[0] ?? {};
};

const resolveProtocol = (format: 'direct' | 'hls', container: string | undefined): L0PlaybackProtocol => {
  if (format === 'hls') return 'hls';
  return String(container || 'mp4').toLowerCase() || 'mp4';
};

const toL0SubtitleFormat = (codec: string | undefined): L0SubtitleDescriptor['format'] => {
  const lowered = String(codec || 'vtt').toLowerCase();
  if (lowered === 'ass' || lowered === 'ssa') return 'ass';
  if (lowered === 'srt' || lowered === 'subrip') return 'srt';
  return lowered === 'ttml' ? 'ttml' : 'vtt';
};

const mapTrack = (stream: JellyfinMediaStream, prefix: string, origin: string): PlaybackTrackDescriptor => {
  const index = typeof stream.Index === 'number' ? stream.Index : 0;
  const label = stream.Language || stream.DisplayTitle || `${prefix}-${String(index)}`;

  const deliveryUrl = stream.DeliveryUrl
    ? (/^https?:\/\//i.test(stream.DeliveryUrl) ? stream.DeliveryUrl : `${origin}${stream.DeliveryUrl.startsWith('/') ? '' : '/'}${stream.DeliveryUrl}`)
    : undefined;

  return {
    index,
    language: stream.Language || 'und',
    displayTitle: stream.DisplayTitle || label,
    ...(stream.Codec ? { codec: stream.Codec } : {}),
    isDefault: Boolean(stream.IsDefault),
    ...(deliveryUrl ? { isExternal: true, deliveryUrl } : {}),
    label,
  };
};

/** Negotiates Direct Play, Direct Stream, or HLS transcode strategy from Jellyfin `MediaSources`. */
export const selectPlaybackStrategy = (input: SelectPlaybackStrategyInput): PlaybackStrategyResult => {
  const origin = String(input.origin || '').replace(/\/+$/, '');
  const source = chooseMediaSource(input);
  const streams = Array.isArray(source.MediaStreams) ? source.MediaStreams : [];
  const mediaSourceId = source.Id || input.itemId;

  const diagnostics = extractDirectPlayDiagnostics(source, streams);
  const subtitleAssets = extractJellyfinSubtitleAssets(origin, input.itemId, mediaSourceId, streams, input.subtitleStreamIndex);
  const format: 'direct' | 'hls' = diagnostics.playMethod === 'Transcode' ? 'hls' : 'direct';

  const apiKeyParam = input.accessToken ? `&api_key=${encodeURIComponent(input.accessToken)}` : '';
  const streamUrl = diagnostics.playMethod === 'Transcode' && source.TranscodingUrl
    ? (/^https?:\/\//i.test(source.TranscodingUrl) ? source.TranscodingUrl : `${origin}${source.TranscodingUrl.startsWith('/') ? '' : '/'}${source.TranscodingUrl}`)
    : `${origin}/Videos/${encodeURIComponent(input.itemId)}/stream?Static=true&MediaSourceId=${encodeURIComponent(mediaSourceId)}${apiKeyParam}`;
  const headers: Record<string, string> = input.authHeader ? { Authorization: input.authHeader, 'X-Emby-Authorization': input.authHeader } : {};

  const audioTracks = streams.filter((s) => s.Type === 'Audio').map((s) => mapTrack(s, 'audio', origin));
  const subtitleTracks = streams.filter((s) => s.Type === 'Subtitle').map((s) => mapTrack(s, 'sub', origin));

  const sourceDescriptor = createPlaybackSourceDescriptor({
    url: streamUrl,
    protocol: resolveProtocol(format, diagnostics.container),
    container: diagnostics.container ?? (format === 'hls' ? 'hls' : 'mp4'),
    videoCodec: diagnostics.videoCodec ?? null,
    audioCodec: diagnostics.audioCodec ?? null,
    subtitles: subtitleTracks.map((t) => ({
      id: `sub-${t.index}`,
      language: t.language,
      label: t.label,
      format: toL0SubtitleFormat(t.codec),
      ...(t.deliveryUrl ? { url: t.deliveryUrl } : {}),
      embedded: !t.isExternal,
      default: t.isDefault,
    })),
    trickplay: input.trickplay ?? null,
  });

  return {
    itemId: input.itemId,
    mediaSourceId,
    playSessionId: input.playSessionId ?? null,
    playMethod: diagnostics.playMethod,
    format,
    streamUrl,
    headers,
    container: diagnostics.container,
    videoCodec: diagnostics.videoCodec,
    audioCodec: diagnostics.audioCodec,
    transcodeReasons: diagnostics.transcodeReasons,
    audioTracks,
    subtitleTracks,
    assSubtitleUrl: subtitleAssets.assSubtitleUrl,
    fontAttachmentUrls: subtitleAssets.fontAttachmentUrls,
    sourceDescriptor,
  };
};
