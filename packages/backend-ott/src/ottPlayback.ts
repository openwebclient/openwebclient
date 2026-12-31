import type { DeviceContext } from '@openwebclient/data-types/device';
import {
  createPlaybackSourceDescriptor,
  type PlaybackSessionRequest,
  type PlaybackSourceDescriptor,
} from '@openwebclient/backend-contract';
import {
  TRACK_SWITCH_MODE,
  type PlaybackAudioTrackDescriptor,
  type PlaybackInfoResult,
  type PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';
import type { JsonHttpRequest, SkipSegment } from '@openwebclient/data-types';

interface OttPlayResponse {
  url?: string; format?: string; token?: string; drm?: unknown;
  audio_tracks?: string[]; subtitle_tracks?: string[]; skip_segments?: SkipSegment[];
  bif_cues?: Array<Record<string, unknown>>; ad_breaks?: Array<Record<string, unknown>>;
  max_concurrent_streams?: number; active_streams?: number;
}

/** Creates the OTT `playback` domain slice implementing `PlaybackSessionNegotiatorPort`. */
export const createStreamingOttPlayback = ({
  request,
  deviceContext,
}: {
  request: JsonHttpRequest;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
}) => ({
  async resolveSession(req: PlaybackSessionRequest): Promise<PlaybackSourceDescriptor> {
    const info = await this.resolvePlaybackInfo(req.itemId, {
      ...(req.audioTrackId ? { preferredAudio: req.audioTrackId } : {}),
      ...(req.subtitleTrackId === null ? { preferredSubtitle: 'off' } : req.subtitleTrackId ? { preferredSubtitle: req.subtitleTrackId } : {}),
    });
    return createPlaybackSourceDescriptor({
      url: info.streamUrl,
      protocol: info.format === 'hls' ? 'hls' : 'dash',
      audioTracks: info.audioTrackDescriptors ?? [],
      subtitles: (info.subtitleTrackDescriptors ?? []).map((s) => ({ ...s, format: s.format ?? 'vtt' })),
    });
  },
  async resolvePlaybackInfo(
    itemId: string,
    { preferredAudio = 'en-US', preferredSubtitle = 'off' }: { preferredAudio?: string; preferredSubtitle?: string; lowMemoryMode?: boolean } = {},
  ): Promise<PlaybackInfoResult> {
    const data = await request<OttPlayResponse>('GET', `/playback/v2/${encodeURIComponent(itemId)}/play`, {
      query: { audio: preferredAudio, subtitle: preferredSubtitle, max_bitrate: deviceContext?.playbackProfile?.maxBitrateKbps },
    });

    const audioList = data.audio_tracks || ['en-US', 'ja-JP'];
    const subtitleList = data.subtitle_tracks || ['off', 'en-US', 'es-419'];
    const audioTrackDescriptors: PlaybackAudioTrackDescriptor[] = audioList.map((lang, idx) => ({
      id: lang, language: lang, label: lang, default: idx === 0, switchMode: TRACK_SWITCH_MODE.IN_BAND,
    }));
    const subtitleTrackDescriptors: PlaybackSubtitleTrackDescriptor[] = subtitleList
      .filter((lang) => lang !== 'off')
      .map((lang, idx) => ({
        id: lang, language: lang, label: lang, format: 'vtt', default: idx === 0, switchMode: TRACK_SWITCH_MODE.SIDECAR, burnedIn: false,
      }));

    return {
      itemId,
      streamUrl: data.url ?? '',
      format: data.format || 'dash',
      playMethod: 'DirectStream',
      ...(data.token !== undefined ? { sessionToken: data.token } : {}),
      drm: data.drm || null,
      audioTracks: audioList,
      audioTrackDescriptors,
      subtitleTracks: subtitleList,
      subtitleTrackDescriptors,
      skipSegments: data.skip_segments || [],
      trickplayCues: data.bif_cues || [],
      adBreaks: data.ad_breaks || [],
      maxConcurrentStreams: data.max_concurrent_streams ?? 4,
      activeStreams: data.active_streams ?? 1,
    };
  },
  async reportProgress({ itemId, positionSec, state, sessionToken }: { itemId: string; positionSec?: number; state?: string; sessionToken?: string }) {
    return request('POST', `/playback/v2/${encodeURIComponent(itemId)}/heartbeat`, { body: { playhead: positionSec, state, token: sessionToken } });
  },
  async stopPlayback({ itemId, positionSec, sessionToken }: { itemId: string; positionSec?: number; sessionToken?: string }) {
    return request('DELETE', `/playback/v2/${encodeURIComponent(itemId)}/session`, { body: { playhead: positionSec, token: sessionToken } });
  },
});
