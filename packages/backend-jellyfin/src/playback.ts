import type { JsonHttpRequest, PlaybackInfoResult } from '@openwebclient/backend-contract/types';
import type { JellyfinAdapterState } from './authAndProfiles.ts';
import {
  extractDirectPlayDiagnostics,
  extractJellyfinSubtitleAssets,
  fetchJellyfinSkipSegments,
  type JellyfinMediaSource,
} from './playbackMetadata.ts';

interface JellyfinPlaybackInfoResponse {
  MediaSources?: Array<JellyfinMediaSource>;
  PlaySessionId?: string;
}

/** Creates the Jellyfin `playback` resolution and progress reporting slice. */
export function createJellyfinPlayback({
  request,
  state,
  origin,
  buildDeviceProfile,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
  buildDeviceProfile: () => Record<string, unknown>;
}) {
  return {
    async resolvePlaybackInfo(
      itemId: string,
      { audioStreamIndex, subtitleStreamIndex }: { audioStreamIndex?: number; subtitleStreamIndex?: number; lowMemoryMode?: boolean } = {},
    ): Promise<PlaybackInfoResult> {
      const data = await request<JellyfinPlaybackInfoResponse>(
        'POST',
        `/Items/${encodeURIComponent(itemId)}/PlaybackInfo`,
        {
          query: { UserId: state.userId },
          body: {
            DeviceProfile: buildDeviceProfile(),
            AudioStreamIndex: audioStreamIndex,
            SubtitleStreamIndex: subtitleStreamIndex,
          },
        },
      );

      const source = data.MediaSources?.[0] ?? {};
      const streams = Array.isArray(source.MediaStreams) ? source.MediaStreams : [];
      const mediaSourceId = source.Id || itemId;
      const diagnostics = extractDirectPlayDiagnostics(source, streams);

      const subtitleAssets = extractJellyfinSubtitleAssets(
        origin,
        itemId,
        mediaSourceId,
        streams,
        subtitleStreamIndex,
      );

      const skipSegments = await fetchJellyfinSkipSegments(request, itemId);
      const apiKeyParam = state.accessToken ? `&api_key=${encodeURIComponent(state.accessToken)}` : '';
      const streamUrl =
        diagnostics.playMethod === 'Transcode' && source.TranscodingUrl
          ? `${origin}${source.TranscodingUrl}`
          : `${origin}/Videos/${encodeURIComponent(itemId)}/stream?Static=true&MediaSourceId=${encodeURIComponent(mediaSourceId)}${apiKeyParam}`;

      return {
        itemId,
        mediaSourceId,
        playSessionId: data.PlaySessionId || null,
        streamUrl,
        format: diagnostics.playMethod === 'Transcode' ? 'hls' : 'direct',
        playMethod: diagnostics.playMethod,
        transcodeReasons: diagnostics.transcodeReasons,
        ...(diagnostics.container !== undefined ? { container: diagnostics.container } : {}),
        ...(diagnostics.videoCodec !== undefined ? { videoCodec: diagnostics.videoCodec } : {}),
        ...(diagnostics.audioCodec !== undefined ? { audioCodec: diagnostics.audioCodec } : {}),
        assSubtitleUrl: subtitleAssets.assSubtitleUrl,
        fontAttachmentUrls: subtitleAssets.fontAttachmentUrls,
        audioTracks: streams
          .filter((s) => s.Type === 'Audio')
          .map((s) => s.Language || s.DisplayTitle || `audio-${String(s.Index ?? 0)}`),
        subtitleTracks: [
          'off',
          ...streams
            .filter((s) => s.Type === 'Subtitle')
            .map((s) => s.Language || s.DisplayTitle || `sub-${String(s.Index ?? 0)}`),
        ],
        skipSegments,
        trickplayCues: [],
        adBreaks: [],
      };
    },
    async getMediaSegments(itemId: string) {
      return fetchJellyfinSkipSegments(request, itemId);
    },
    async reportProgress({ itemId, positionSec, state: playState, playSessionId }: { itemId: string; positionSec?: number; state?: string; playSessionId?: string | null }) {
      return request('POST', '/Sessions/Playing/Progress', {
        body: { ItemId: itemId, PlaySessionId: playSessionId, PositionTicks: Math.round((positionSec || 0) * 10_000_000), IsPaused: playState === 'paused' },
      });
    },
    async stopPlayback({ itemId, positionSec, playSessionId }: { itemId: string; positionSec?: number; playSessionId?: string | null }) {
      return request('POST', '/Sessions/Playing/Stopped', {
        body: { ItemId: itemId, PlaySessionId: playSessionId, PositionTicks: Math.round((positionSec || 0) * 10_000_000) },
      });
    },
  };
}
