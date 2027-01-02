import { PLAY_METHOD, type PlayMethod } from '@openwebclient/data-types/player';
import { buildAbsoluteUrl } from '../subtitleDeliveryUrls.ts';
import {
  createPlaybackSourceDescriptor,
  TRACK_SWITCH_MODE,
  type L0TrickplayDescriptor,
  type PlaybackSourceDescriptor,
} from '@openwebclient/backend-contract/l0';
import {
  detectServerBurnedInSubtitleIndex,
  extractDirectPlayDiagnostics,
  extractJellyfinSubtitleAssets,
  type JellyfinMediaSource,
} from '../playbackMetadata.ts';
import { JELLYFIN_AUTH_HEADER } from '../auth/headers.ts';
import {
  chooseMediaSource, disambiguateTrackLabels, isStreamingFormat, mapPlaybackTrack, resolveProtocol,
  STREAMING_FORMAT, STREAMING_FORMATS, toL0SubtitleFormat, type PlaybackTrackDescriptor, type StreamingFormat,
} from './strategyHelpers.ts';

export { isStreamingFormat, STREAMING_FORMAT, STREAMING_FORMATS, type PlaybackTrackDescriptor, type StreamingFormat };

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
  readonly playMethod: PlayMethod;
  readonly format: StreamingFormat;
  readonly streamUrl: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly container: string | undefined;
  readonly videoCodec: string | undefined;
  readonly audioCodec: string | undefined;
  readonly transcodeReasons: string[];
  readonly audioTracks: PlaybackTrackDescriptor[];
  readonly subtitleTracks: PlaybackTrackDescriptor[];
  readonly assSubtitleUrl: string | null;
  readonly subtitlesUrl: string | null;
  readonly fontAttachmentUrls: string[];
  readonly sourceDescriptor: PlaybackSourceDescriptor;
}

/** Negotiates Direct Play, Direct Stream, or HLS transcode strategy from Jellyfin `MediaSources`. */
export const selectPlaybackStrategy = (input: SelectPlaybackStrategyInput): PlaybackStrategyResult => {
  const origin = String(input.origin || '').replace(/\/+$/, '');
  const source = chooseMediaSource(input.mediaSources, input.source, input.preferredMediaSourceId);
  const streams = Array.isArray(source.MediaStreams) ? source.MediaStreams : [];
  const mediaSourceId = source.Id || input.itemId;

  const diagnostics = extractDirectPlayDiagnostics(source, streams);
  const subtitleAssets = extractJellyfinSubtitleAssets(
    origin,
    input.itemId,
    mediaSourceId,
    streams,
    input.subtitleStreamIndex,
    input.accessToken,
  );
  const format: StreamingFormat = diagnostics.playMethod === PLAY_METHOD.TRANSCODE ? STREAMING_FORMAT.HLS : STREAMING_FORMAT.DIRECT;

  const apiKeyParam = input.accessToken ? `&api_key=${encodeURIComponent(input.accessToken)}` : '';
  const streamUrl = diagnostics.playMethod === PLAY_METHOD.TRANSCODE && source.TranscodingUrl
    ? buildAbsoluteUrl(origin, source.TranscodingUrl)
    : `${origin}/Videos/${encodeURIComponent(input.itemId)}/stream?Static=true&MediaSourceId=${encodeURIComponent(mediaSourceId)}${apiKeyParam}`;
  const headers: Record<string, string> = input.authHeader
    ? { [JELLYFIN_AUTH_HEADER.AUTHORIZATION]: input.authHeader, [JELLYFIN_AUTH_HEADER.EMBY_AUTHORIZATION]: input.authHeader }
    : {};

  const audioSwitchMode = diagnostics.playMethod === PLAY_METHOD.TRANSCODE ? TRACK_SWITCH_MODE.SERVER_RENEGOTIATE : TRACK_SWITCH_MODE.IN_BAND;
  const audioTracks = disambiguateTrackLabels(
    streams
      .filter((s) => s.Type === 'Audio')
      .map((s) => ({
        ...mapPlaybackTrack(s, 'audio', origin, input.accessToken),
        switchMode: audioSwitchMode,
      })),
  );

  const burnedInIdx = detectServerBurnedInSubtitleIndex(source, streams);
  const subtitleTracks = disambiguateTrackLabels(
    streams
      .filter((s) => s.Type === 'Subtitle')
      .map((s) => {
        const mapped = mapPlaybackTrack(s, 'sub', origin, input.accessToken, { itemId: input.itemId, mediaSourceId });
        const switchMode = mapped.requiresServerBurnIn ? TRACK_SWITCH_MODE.SERVER_RENEGOTIATE : TRACK_SWITCH_MODE.SIDECAR;
        const burnedIn = burnedInIdx !== null
          ? mapped.index === burnedInIdx
          : Boolean(mapped.requiresServerBurnIn && input.subtitleStreamIndex === mapped.index);
        return { ...mapped, switchMode, burnedIn };
      }),
  );

  const sourceDescriptor = createPlaybackSourceDescriptor({
    url: streamUrl,
    protocol: resolveProtocol(format, diagnostics.container),
    container: diagnostics.container ?? (format === STREAMING_FORMAT.HLS ? STREAMING_FORMAT.HLS : 'mp4'),
    videoCodec: diagnostics.videoCodec ?? null,
    audioCodec: diagnostics.audioCodec ?? null,
    audioTracks: audioTracks.map((t) => ({
      id: t.id, language: t.language, label: t.label, switchMode: t.switchMode ?? audioSwitchMode,
      ...(t.codec ? { codec: t.codec } : {}), ...(t.channels !== undefined ? { channels: t.channels } : {}), default: t.isDefault,
    })),
    subtitles: subtitleTracks.map((t) => ({
      id: t.id, language: t.language, label: t.label, format: toL0SubtitleFormat(t.codec),
      ...(t.codec ? { codec: t.codec } : {}), ...(t.url ? { url: t.url } : {}), ...(t.fallbackUrls ? { fallbackUrls: t.fallbackUrls } : {}),
      ...(t.requiresServerBurnIn !== undefined ? { requiresServerBurnIn: t.requiresServerBurnIn } : {}),
      ...(t.switchMode ? { switchMode: t.switchMode } : {}), ...(t.burnedIn !== undefined ? { burnedIn: t.burnedIn } : {}),
      embedded: !t.isExternal, default: t.isDefault,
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
    subtitlesUrl: subtitleAssets.subtitlesUrl,
    fontAttachmentUrls: subtitleAssets.fontAttachmentUrls,
    sourceDescriptor,
  };
};
