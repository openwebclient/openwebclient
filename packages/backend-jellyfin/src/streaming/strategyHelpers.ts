import type { L0PlaybackProtocol, L0SubtitleDescriptor, TrackSwitchMode } from '@openwebclient/backend-contract/l0';
import { isImageSubtitleCodec } from '@openwebclient/data-types';
import { appendApiKey, buildAbsoluteUrl } from '../subtitleDeliveryUrls.ts';
import {
  buildJellyfinSubtitleFallbackUrls,
  type JellyfinMediaSource,
  type JellyfinMediaStream,
} from '../playbackMetadata.ts';

/** Frozen Jellyfin HTTP authentication header names and scheme. */
export const JELLYFIN_AUTH_HEADER = /*#__PURE__*/ Object.freeze({
  AUTHORIZATION: 'Authorization',
  EMBY_AUTHORIZATION: 'X-Emby-Authorization',
  MEDIA_BROWSER_SCHEME: 'MediaBrowser',
} as const);

/** Streaming transport format selected by `selectPlaybackStrategy`. */
export const STREAMING_FORMAT = /*#__PURE__*/ Object.freeze({
  DIRECT: 'direct',
  HLS: 'hls',
} as const);

/** Union of supported Jellyfin playback strategy streaming formats. */
export type StreamingFormat = (typeof STREAMING_FORMAT)[keyof typeof STREAMING_FORMAT];

/** Frozen list of valid `StreamingFormat` values. */
export const STREAMING_FORMATS: readonly StreamingFormat[] = /*#__PURE__*/ Object.freeze(
  Object.values(STREAMING_FORMAT),
);

/** Runtime type guard verifying whether `value` is a valid `StreamingFormat`. */
export const isStreamingFormat = (value: unknown): value is StreamingFormat =>
  value === STREAMING_FORMAT.DIRECT || value === STREAMING_FORMAT.HLS;

/** Normalized audio or subtitle track descriptor returned by `selectPlaybackStrategy`. */
export interface PlaybackTrackDescriptor {
  readonly id: string;
  readonly index: number;
  readonly language: string;
  readonly displayTitle: string;
  readonly codec?: string;
  readonly channels?: number;
  readonly isDefault: boolean;
  readonly default?: boolean;
  readonly isExternal?: boolean;
  readonly deliveryUrl?: string;
  readonly url?: string;
  readonly fallbackUrls?: ReadonlyArray<string>;
  readonly requiresServerBurnIn?: boolean;
  readonly switchMode?: TrackSwitchMode;
  readonly burnedIn?: boolean;
  readonly embedded?: boolean;
  readonly label: string;
}

export const chooseMediaSource = (
  mediaSources?: ReadonlyArray<JellyfinMediaSource>,
  source?: JellyfinMediaSource,
  preferredMediaSourceId?: string,
): JellyfinMediaSource => {
  if (source) return source;
  const list = mediaSources ?? [];
  if (preferredMediaSourceId) {
    const matched = list.find((s) => s.Id === preferredMediaSourceId);
    if (matched) return matched;
  }
  return list.find((s) => s.SupportsDirectPlay) ?? list.find((s) => s.SupportsDirectStream) ?? list[0] ?? {};
};

export const resolveProtocol = (format: StreamingFormat, container: string | undefined): L0PlaybackProtocol => {
  if (format === STREAMING_FORMAT.HLS) return STREAMING_FORMAT.HLS;
  return String(container || 'mp4').toLowerCase() || 'mp4';
};

export const toL0SubtitleFormat = (codec: string | undefined): L0SubtitleDescriptor['format'] => {
  const lowered = String(codec || 'vtt').toLowerCase();
  if (lowered === 'ass' || lowered === 'ssa') return 'ass';
  if (lowered === 'srt' || lowered === 'subrip') return 'srt';
  return lowered === 'ttml' ? 'ttml' : 'vtt';
};

export const mapPlaybackTrack = (
  stream: JellyfinMediaStream,
  prefix: string,
  origin: string,
  accessToken?: string | null,
  subtitleTarget?: { readonly itemId: string; readonly mediaSourceId: string },
): PlaybackTrackDescriptor => {
  const index = typeof stream.Index === 'number' ? stream.Index : 0;
  const label = stream.Language || stream.DisplayTitle || `${prefix}-${String(index)}`;

  const rawDeliveryUrl = stream.DeliveryUrl
    ? buildAbsoluteUrl(origin, stream.DeliveryUrl)
    : undefined;
  const deliveryUrl = rawDeliveryUrl ? appendApiKey(rawDeliveryUrl, accessToken) : undefined;

  const isSub = prefix === 'sub' && subtitleTarget !== undefined;
  const requiresServerBurnIn = isSub ? isImageSubtitleCodec(stream.Codec) : undefined;
  const fallbackUrls = isSub && !requiresServerBurnIn
    ? buildJellyfinSubtitleFallbackUrls(origin, subtitleTarget.itemId, subtitleTarget.mediaSourceId, stream, accessToken)
    : isSub
      ? []
      : undefined;
  const url = deliveryUrl ?? fallbackUrls?.[0];

  return {
    id: `${prefix}-${String(index)}`,
    index,
    language: stream.Language || 'und',
    displayTitle: stream.DisplayTitle || label,
    ...(stream.Codec ? { codec: stream.Codec } : {}),
    ...(typeof stream.Channels === 'number' ? { channels: stream.Channels } : {}),
    isDefault: Boolean(stream.IsDefault),
    default: Boolean(stream.IsDefault),
    ...(deliveryUrl ? { isExternal: true, deliveryUrl } : {}),
    ...(url ? { url } : {}),
    ...(fallbackUrls !== undefined ? { fallbackUrls } : {}),
    ...(requiresServerBurnIn !== undefined ? { requiresServerBurnIn } : {}),
    ...(isSub ? { embedded: !deliveryUrl } : {}),
    label,
  };
};

/** Ensures sibling audio/subtitle tracks never share an identical UI `label`. */
export const disambiguateTrackLabels = (tracks: ReadonlyArray<PlaybackTrackDescriptor>): PlaybackTrackDescriptor[] => {
  const counts = new Map<string, number>();
  for (const t of tracks) counts.set(t.label, (counts.get(t.label) ?? 0) + 1);

  const used = new Set<string>();
  return tracks.map((t) => {
    if ((counts.get(t.label) ?? 0) <= 1 && !used.has(t.label)) {
      used.add(t.label);
      return t;
    }

    const detail = t.displayTitle && t.displayTitle !== t.label ? t.displayTitle : t.codec || `#${t.index}`;
    let nextLabel = `${t.label} (${detail})`;
    if (used.has(nextLabel)) nextLabel = `${nextLabel} #${t.index}`;
    used.add(nextLabel);
    return { ...t, label: nextLabel };
  });
};
