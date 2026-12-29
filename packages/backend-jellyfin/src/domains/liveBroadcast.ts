import { normalizeMediaItem, type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import { createPlaybackSourceDescriptor, type PlaybackSourceDescriptor } from '@openwebclient/backend-contract/l0';
import type { JsonHttpRequest } from '@openwebclient/data-types/backend';
import type { JellyfinAdapterState } from '../authAndProfiles.ts';
import { normalizeEpgProgram, type NormalizedEpgProgram } from './epg.ts';

export { normalizeEpgProgram };
export type { NormalizedEpgProgram };

/** Creates the Jellyfin `liveTv` domain slice (channels, EPG guide timing, DVR timers & series timers). */
export const createJellyfinLiveTv = ({
  request,
  state,
  origin,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
}) => {
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');

  return {
    async getChannels() {
      const data = await request<{ Items?: RawMediaItemInput[] }>('GET', '/LiveTv/Channels', { query: { UserId: state.userId } });
      return (data.Items || []).map(normalizeMediaItem);
    },
    async getGuide({
      startIso,
      endIso,
      channelIds,
      nowMs,
    }: { startIso?: string; endIso?: string; channelIds?: ReadonlyArray<string>; nowMs?: number } = {}) {
      const data = await request<{ Items?: unknown[] }>('GET', '/LiveTv/Programs', {
        query: {
          UserId: state.userId,
          MinStartDate: startIso,
          MaxEndDate: endIso,
          ...(channelIds && channelIds.length > 0 ? { ChannelIds: channelIds.join(',') } : {}),
        },
      });
      return (data.Items || []).map((item) => normalizeEpgProgram(item, nowMs));
    },
    async listTimers() {
      const data = await request<{ Items?: unknown[] }>('GET', '/LiveTv/Timers');
      return data.Items || [];
    },
    async getTimerDefaults(programId?: string) {
      return request<Record<string, unknown>>('GET', '/LiveTv/Timers/Defaults', {
        ...(programId ? { query: { programId } } : {}),
      });
    },
    async scheduleTimer({
      programId,
      channelId,
      name,
      startDate,
      endDate,
      prePaddingSeconds,
      postPaddingSeconds,
    }: {
      programId?: string;
      channelId?: string;
      name?: string;
      startDate?: string;
      endDate?: string;
      prePaddingSeconds?: number;
      postPaddingSeconds?: number;
    }) {
      return request('POST', '/LiveTv/Timers', {
        body: {
          ProgramId: programId,
          ChannelId: channelId,
          Name: name,
          ...(startDate ? { StartDate: startDate } : {}),
          ...(endDate ? { EndDate: endDate } : {}),
          ...(prePaddingSeconds !== undefined ? { PrePaddingSeconds: prePaddingSeconds } : {}),
          ...(postPaddingSeconds !== undefined ? { PostPaddingSeconds: postPaddingSeconds } : {}),
        },
      });
    },
    async cancelTimer(timerId: string) {
      await request('DELETE', `/LiveTv/Timers/${encodeURIComponent(timerId)}`);
      return { cancelled: timerId };
    },
    async listSeriesTimers() {
      const data = await request<{ Items?: unknown[] }>('GET', '/LiveTv/SeriesTimers');
      return data.Items || [];
    },
    async scheduleSeriesTimer({
      programId,
      channelId,
      name,
      recordAnyTime = true,
      recordAnyChannel = false,
      keepUpTo = 0,
    }: {
      programId?: string;
      channelId?: string;
      name?: string;
      recordAnyTime?: boolean;
      recordAnyChannel?: boolean;
      keepUpTo?: number;
    }) {
      return request('POST', '/LiveTv/SeriesTimers', {
        body: { ProgramId: programId, ChannelId: channelId, Name: name, RecordAnyTime: recordAnyTime, RecordAnyChannel: recordAnyChannel, KeepUpTo: keepUpTo },
      });
    },
    async cancelSeriesTimer(seriesTimerId: string) {
      await request('DELETE', `/LiveTv/SeriesTimers/${encodeURIComponent(seriesTimerId)}`);
      return { cancelled: seriesTimerId };
    },
    getChannelStreamDescriptor(channelId: string): PlaybackSourceDescriptor {
      const apiKeyParam = state.accessToken ? `?api_key=${encodeURIComponent(state.accessToken)}` : '';
      return createPlaybackSourceDescriptor({
        url: `${cleanOrigin}/LiveTv/Channels/${encodeURIComponent(channelId)}/hls/master.m3u8${apiKeyParam}`,
        protocol: 'hls',
        container: 'mpegts',
      });
    },
  };
};
