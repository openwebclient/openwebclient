import {
  createPlaybackSourceDescriptor,
  type PlaybackSessionRequest,
  type PlaybackSourceDescriptor,
} from '@openwebclient/backend-contract/l0';
import {
  TRACK_SWITCH_MODE,
  type PlaybackAudioTrackDescriptor,
  type PlaybackInfoResult,
  type PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';
import { OPEN_REFERENCE_STREAMS, buildSampleWebVtt } from '../seedData.ts';
import type { InMemoryStore } from './authAndProfiles.ts';
import { resolveInMemoryItem } from './catalog.ts';

/** Creates the in-memory playback domain slice for test and reference adapters. */
export const createInMemoryPlayback = (store: InMemoryStore) => {
  const { catalogItems, watchHistory, isJellyfin } = store;

  return {
    async resolveSession(req: PlaybackSessionRequest): Promise<PlaybackSourceDescriptor> {
      const info = await this.resolvePlaybackInfo(req.itemId);
      return createPlaybackSourceDescriptor({
        url: info.streamUrl,
        protocol: info.format === 'hls' ? 'hls' : 'dash',
        audioTracks: info.audioTrackDescriptors ?? [],
        subtitles: (info.subtitleTrackDescriptors ?? []).map((s) => ({ ...s, format: s.format ?? 'vtt' })),
      });
    },
    async resolvePlaybackInfo(
      itemId: string,
      { lowMemoryMode = false }: { lowMemoryMode?: boolean } = {},
    ): Promise<PlaybackInfoResult> {
      const item = resolveInMemoryItem(store, itemId) ?? catalogItems[0];
      const resolvedId = item?.id ?? itemId;
      const resolvedTitle = item?.title ?? 'Reference Media';

      const customUrl = typeof item?.['streamUrl'] === 'string' ? item['streamUrl'] : null;
      const customFmt = typeof item?.['streamFormat'] === 'string' ? item['streamFormat'] : null;
      const isLive = Boolean(item?.isLive);
      const hasEmbeddedSubs = Boolean(item?.['hasEmbeddedSubtitles']);

      const streamUrl = customUrl ?? (isJellyfin ? OPEN_REFERENCE_STREAMS.hls : OPEN_REFERENCE_STREAMS.dash);
      const format = customFmt ?? (isJellyfin ? 'hls' : 'dash');
      const audioTracks = hasEmbeddedSubs ? ['en-US'] : ['Default'];
      const subtitleTracks = isLive ? ['off'] : hasEmbeddedSubs ? ['off', 'en'] : ['off', 'en-US'];

      const audioTrackDescriptors: PlaybackAudioTrackDescriptor[] = audioTracks.map((lang, idx) => ({
        id: lang, language: lang, label: lang, default: idx === 0, switchMode: TRACK_SWITCH_MODE.IN_BAND,
      }));
      const subtitleTrackDescriptors: PlaybackSubtitleTrackDescriptor[] = subtitleTracks
        .filter((lang) => lang !== 'off')
        .map((lang, idx) => ({
          id: lang, language: lang, label: lang, format: 'vtt', default: idx === 0, switchMode: TRACK_SWITCH_MODE.SIDECAR, burnedIn: false,
        }));
      const sampleSubtitlesVtt =
        isLive || hasEmbeddedSubs
          ? undefined
          : buildSampleWebVtt(resolvedTitle, format.toUpperCase(), item?.durationSec || 600, item?.synopsis || '');

      return {
        itemId: resolvedId,
        streamUrl,
        format,
        playMethod: isJellyfin ? (lowMemoryMode ? 'Transcode' : 'DirectPlay') : 'DirectStream',
        audioTracks,
        audioTrackDescriptors,
        subtitleTracks,
        subtitleTrackDescriptors,
        ...(sampleSubtitlesVtt ? { sampleSubtitlesVtt } : {}),
        skipSegments: item?.skipSegments ?? [],
        trickplayCues: [
          { startSec: 0, endSec: 60, spriteUrl: `./trickplay/${resolvedId}/0.jpg` },
          { startSec: 60, endSec: 120, spriteUrl: `./trickplay/${resolvedId}/1.jpg` },
        ],
        adBreaks: isJellyfin || isLive ? [] : [{ id: 'ad-midroll', startSec: 600, remainingSec: 15 }],
        maxConcurrentStreams: 4,
        activeStreams: 1,
      };
    },
    async reportProgress({ itemId, positionSec }: { itemId: string; positionSec: number }) {
      const item = catalogItems.find((i) => i.id === itemId);
      if (item) {
        item.resumeSec = positionSec;
        const idx = watchHistory.findIndex((h) => h.id === itemId);
        if (idx >= 0) watchHistory.splice(idx, 1);
        watchHistory.unshift({ ...item, resumeSec: positionSec });
      }
      return { recorded: true, positionSec };
    },
    async stopPlayback({ itemId, positionSec }: { itemId: string; positionSec: number }) {
      return { stopped: true, itemId, positionSec };
    },
  };
};
