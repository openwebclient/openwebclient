import { TRACK_SWITCH_MODE, type PlaybackSessionNegotiatorPort, type PlaybackSessionRequest, type PlaybackSourceDescriptor } from '@openwebclient/backend-contract/l0';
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
  audioTrackId?: string;
  subtitleTrackId?: string | null;
  startTimeSec?: number;
  audioStreamIndex?: number;
  subtitleStreamIndex?: number;
  lowMemoryMode?: boolean;
  mediaSourceId?: string;
  includeTrickplay?: boolean;
  subtitleRequiresServerBurnIn?: boolean;
}

const parseTrackStreamIndex = (trackId: string | undefined): number | undefined => {
  if (!trackId) return undefined;
  const parsed = Number(trackId.replace(/^(?:audio|sub)-/, ''));
  return Number.isFinite(parsed) ? parsed : undefined;
};

const resolveTrackIndices = (opts: ResolvePlaybackOptions) => {
  const audioStreamIndex = opts.audioStreamIndex ?? parseTrackStreamIndex(opts.audioTrackId);
  const strategySubtitleStreamIndex = opts.subtitleTrackId === null ? -1 : (opts.subtitleStreamIndex ?? parseTrackStreamIndex(opts.subtitleTrackId));
  return { audioStreamIndex, wireSubtitleStreamIndex: strategySubtitleStreamIndex ?? -1, strategySubtitleStreamIndex };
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
    const { audioStreamIndex, wireSubtitleStreamIndex } = resolveTrackIndices(opts);
    const startTimeTicks = typeof opts.startTimeSec === 'number' && Number.isFinite(opts.startTimeSec) && opts.startTimeSec > 0
      ? Math.floor(opts.startTimeSec * 10_000_000) : undefined;

    return request<JellyfinPlaybackInfoResponse>('POST', `/Items/${encodeURIComponent(itemId)}/PlaybackInfo`, {
      query: { UserId: state.userId },
      body: {
        DeviceProfile: buildDeviceProfile(), AudioStreamIndex: audioStreamIndex, SubtitleStreamIndex: wireSubtitleStreamIndex,
        AlwaysBurnInSubtitleWhenTranscoding: Boolean(opts.subtitleRequiresServerBurnIn && wireSubtitleStreamIndex >= 0),
        ...(startTimeTicks !== undefined ? { StartTimeTicks: startTimeTicks } : {}),
        ...(opts.mediaSourceId ? { MediaSourceId: opts.mediaSourceId } : {}),
      },
    });
  };

  const negotiateStrategy = (itemId: string, data: JellyfinPlaybackInfoResponse, opts: ResolvePlaybackOptions): PlaybackStrategyResult => {
    const authHeader = getAuthHeader?.();
    const { strategySubtitleStreamIndex } = resolveTrackIndices(opts);
    return selectPlaybackStrategy({
      origin,
      itemId,
      mediaSources: data.MediaSources ?? [],
      ...(opts.mediaSourceId !== undefined ? { preferredMediaSourceId: opts.mediaSourceId } : {}),
      playSessionId: data.PlaySessionId ?? null,
      accessToken: state.accessToken,
      ...(authHeader ? { authHeader } : {}),
      subtitleStreamIndex: strategySubtitleStreamIndex ?? -1,
    });
  };

  const selectStrategy = async (itemId: string, opts: ResolvePlaybackOptions = {}) =>
    negotiateStrategy(itemId, await requestPlaybackInfo(itemId, opts), opts);

  const negotiator: PlaybackSessionNegotiatorPort = {
    async resolveSession(req: PlaybackSessionRequest): Promise<PlaybackSourceDescriptor> {
      const strategy = await selectStrategy(req.itemId, {
        ...(req.audioTrackId !== undefined ? { audioTrackId: req.audioTrackId } : {}),
        ...(req.subtitleTrackId !== undefined ? { subtitleTrackId: req.subtitleTrackId } : {}),
        ...(req.resumePositionSec !== undefined ? { startTimeSec: req.resumePositionSec } : {}),
      });
      return strategy.sourceDescriptor;
    },
  };

  return {
    selectPlaybackStrategy: selectStrategy,
    resolveSession: negotiator.resolveSession,
    async resolvePlaybackInfo(itemId: string, opts: ResolvePlaybackOptions = {}): Promise<PlaybackInfoResult & { subtitleRequiresServerBurnIn: boolean }> {
      const [data, skipSegments] = await Promise.all([requestPlaybackInfo(itemId, opts), fetchJellyfinSkipSegments(request, itemId)]);
      const strategy = negotiateStrategy(itemId, data, opts);
      const { strategySubtitleStreamIndex } = resolveTrackIndices(opts);
      const activeSub = strategySubtitleStreamIndex !== undefined && strategySubtitleStreamIndex >= 0
        ? strategy.subtitleTracks.find((t) => t.index === strategySubtitleStreamIndex) : undefined;
      const subtitleRequiresServerBurnIn = Boolean(activeSub?.requiresServerBurnIn || strategy.subtitleTracks.some((t) => Boolean(t.burnedIn)));
      const inlineTrickplay = data.MediaSources?.[0]?.Trickplay ?? data.Trickplay;

      const trickplay = inlineTrickplay !== undefined
        ? normalizeTrickplayMetadata({ origin, itemId, mediaSourceId: strategy.mediaSourceId, trickplayMap: inlineTrickplay, accessToken: state.accessToken })
        : opts.includeTrickplay
          ? await fetchTrickplayInfo(request, { origin, itemId, userId: state.userId, mediaSourceId: strategy.mediaSourceId, accessToken: state.accessToken })
          : null;

      return {
        itemId, mediaSourceId: strategy.mediaSourceId, playSessionId: strategy.playSessionId,
        streamUrl: strategy.streamUrl, format: strategy.format, playMethod: strategy.playMethod,
        transcodeReasons: strategy.transcodeReasons,
        ...(strategy.container !== undefined ? { container: strategy.container } : {}),
        ...(strategy.videoCodec !== undefined ? { videoCodec: strategy.videoCodec } : {}),
        ...(strategy.audioCodec !== undefined ? { audioCodec: strategy.audioCodec } : {}),
        assSubtitleUrl: strategy.assSubtitleUrl, subtitlesUrl: strategy.subtitlesUrl, fontAttachmentUrls: strategy.fontAttachmentUrls,
        subtitleRequiresServerBurnIn,
        audioTracks: strategy.audioTracks.map((t) => t.label),
        audioTrackDescriptors: strategy.audioTracks.map((t) => ({
          ...t,
          switchMode: t.switchMode ?? (strategy.playMethod === 'Transcode' ? TRACK_SWITCH_MODE.SERVER_RENEGOTIATE : TRACK_SWITCH_MODE.IN_BAND),
        })),
        subtitleTracks: ['off', ...strategy.subtitleTracks.map((t) => t.label)],
        subtitleTrackDescriptors: strategy.subtitleTracks,
        skipSegments, trickplayCues: trickplay ? trickplay.cues.map((c) => ({ ...c })) : [], adBreaks: [],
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
