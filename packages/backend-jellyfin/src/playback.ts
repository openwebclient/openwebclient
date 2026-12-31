import type {
  PlaybackSessionNegotiatorPort,
  PlaybackSessionRequest,
  PlaybackSourceDescriptor,
} from '@openwebclient/backend-contract/l0';
import type { JsonHttpRequest, PlaybackInfoResult } from '@openwebclient/data-types/backend';
import type { JellyfinAdapterState } from './authAndProfiles.ts';
import type { JellyfinMediaSource } from './playbackMetadata.ts';
import { createJellyfinPlayStateReporter } from './streaming/playState.ts';
import { selectPlaybackStrategy, type PlaybackStrategyResult } from './streaming/strategy.ts';
import { fetchTrickplayInfo } from './streaming/trickplay.ts';
import { normalizeTrickplayMetadata } from './streaming/trickplayNormalize.ts';
import { fetchJellyfinSkipSegments, fetchMediaSegments } from './skipSegments.ts';

interface JellyfinPlaybackInfoResponse {
  MediaSources?: Array<JellyfinMediaSource & { Trickplay?: unknown }>;
  PlaySessionId?: string;
  Trickplay?: unknown;
}

/** Options accepted by `resolvePlaybackInfo` and `selectPlaybackStrategy`. */
export interface ResolvePlaybackOptions {
  audioStreamIndex?: number;
  subtitleStreamIndex?: number;
  startTimeSec?: number;
  lowMemoryMode?: boolean;
  mediaSourceId?: string;
  includeTrickplay?: boolean;
}

const parseTrackStreamIndex = (trackId: string | undefined): number | undefined => {
  if (!trackId) return undefined;
  const stripped = trackId.replace(/^(?:audio|sub)-/, '');
  const parsed = Number(stripped);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/** Creates the Jellyfin `playback` resolution, Trickplay, MediaSegments, and PlayState reporting slice. */
export const createJellyfinPlayback = ({
  request,
  state,
  origin,
  buildDeviceProfile,
  getAuthHeader,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
  buildDeviceProfile: () => Record<string, unknown>;
  getAuthHeader?: () => string;
}) => {
  const requestPlaybackInfo = async (itemId: string, opts: ResolvePlaybackOptions = {}) => {
    const startTimeTicks =
      typeof opts.startTimeSec === 'number' && Number.isFinite(opts.startTimeSec) && opts.startTimeSec > 0
        ? Math.floor(opts.startTimeSec * 10_000_000)
        : undefined;
    return request<JellyfinPlaybackInfoResponse>('POST', `/Items/${encodeURIComponent(itemId)}/PlaybackInfo`, {
      query: { UserId: state.userId },
      body: {
        DeviceProfile: buildDeviceProfile(),
        AudioStreamIndex: opts.audioStreamIndex,
        SubtitleStreamIndex: opts.subtitleStreamIndex ?? -1,
        ...(startTimeTicks !== undefined ? { StartTimeTicks: startTimeTicks } : {}),
        ...(opts.mediaSourceId ? { MediaSourceId: opts.mediaSourceId } : {}),
      },
    });
  };

  const negotiateStrategy = (itemId: string, data: JellyfinPlaybackInfoResponse, opts: ResolvePlaybackOptions): PlaybackStrategyResult => {
    const authHeader = getAuthHeader?.();
    return selectPlaybackStrategy({
      origin,
      itemId,
      mediaSources: data.MediaSources ?? [],
      ...(opts.mediaSourceId !== undefined ? { preferredMediaSourceId: opts.mediaSourceId } : {}),
      playSessionId: data.PlaySessionId ?? null,
      accessToken: state.accessToken,
      ...(authHeader ? { authHeader } : {}),
      ...(opts.subtitleStreamIndex !== undefined ? { subtitleStreamIndex: opts.subtitleStreamIndex } : {}),
    });
  };

  const resolveStrategyForItem = async (itemId: string, opts: ResolvePlaybackOptions = {}) =>
    negotiateStrategy(itemId, await requestPlaybackInfo(itemId, opts), opts);

  const sessionNegotiator: PlaybackSessionNegotiatorPort = {
    async resolveSession(req: PlaybackSessionRequest): Promise<PlaybackSourceDescriptor> {
      const audioStreamIndex = parseTrackStreamIndex(req.audioTrackId);
      const subtitleStreamIndex = req.subtitleTrackId === null ? -1 : parseTrackStreamIndex(req.subtitleTrackId);
      const strategy = await resolveStrategyForItem(req.itemId, {
        ...(audioStreamIndex !== undefined ? { audioStreamIndex } : {}),
        ...(subtitleStreamIndex !== undefined ? { subtitleStreamIndex } : {}),
        ...(req.resumePositionSec !== undefined ? { startTimeSec: req.resumePositionSec } : {}),
      });
      return strategy.sourceDescriptor;
    },
  };

  return {
    selectPlaybackStrategy: resolveStrategyForItem,
    resolveSession: sessionNegotiator.resolveSession,
    async resolvePlaybackInfo(itemId: string, opts: ResolvePlaybackOptions = {}): Promise<PlaybackInfoResult> {
      const data = await requestPlaybackInfo(itemId, opts);
      const strategy = negotiateStrategy(itemId, data, opts);
      const skipSegments = await fetchJellyfinSkipSegments(request, itemId);
      const inlineTrickplay = data.MediaSources?.[0]?.Trickplay ?? data.Trickplay;

      const trickplay = inlineTrickplay !== undefined
        ? normalizeTrickplayMetadata({ origin, itemId, mediaSourceId: strategy.mediaSourceId, trickplayMap: inlineTrickplay, accessToken: state.accessToken })
        : opts.includeTrickplay
          ? await fetchTrickplayInfo(request, { origin, itemId, userId: state.userId, mediaSourceId: strategy.mediaSourceId, accessToken: state.accessToken })
          : null;

      return {
        itemId,
        mediaSourceId: strategy.mediaSourceId,
        playSessionId: strategy.playSessionId,
        streamUrl: strategy.streamUrl,
        format: strategy.format,
        playMethod: strategy.playMethod,
        transcodeReasons: strategy.transcodeReasons,
        ...(strategy.container !== undefined ? { container: strategy.container } : {}),
        ...(strategy.videoCodec !== undefined ? { videoCodec: strategy.videoCodec } : {}),
        ...(strategy.audioCodec !== undefined ? { audioCodec: strategy.audioCodec } : {}),
        assSubtitleUrl: strategy.assSubtitleUrl,
        subtitlesUrl: strategy.subtitlesUrl,
        fontAttachmentUrls: strategy.fontAttachmentUrls,
        audioTracks: strategy.audioTracks.map((t) => t.label),
        audioTrackDescriptors: strategy.audioTracks,
        subtitleTracks: ['off', ...strategy.subtitleTracks.map((t) => t.label)],
        subtitleTrackDescriptors: strategy.subtitleTracks,
        skipSegments,
        trickplayCues: trickplay ? trickplay.cues.map((c) => ({ ...c })) : [],
        adBreaks: [],
      };
    },
    fetchTrickplayInfo: (itemId: string, opts: { mediaSourceId?: string; preferredWidth?: number } = {}) =>
      fetchTrickplayInfo(request, {
        origin, itemId, userId: state.userId, accessToken: state.accessToken,
        ...(opts.mediaSourceId !== undefined ? { mediaSourceId: opts.mediaSourceId } : {}),
        ...(opts.preferredWidth !== undefined ? { preferredWidth: opts.preferredWidth } : {}),
      }),
    fetchMediaSegments: (itemId: string) => fetchMediaSegments(request, itemId),
    getMediaSegments: (itemId: string) => fetchJellyfinSkipSegments(request, itemId),
    ...createJellyfinPlayStateReporter(request),
  };
};
