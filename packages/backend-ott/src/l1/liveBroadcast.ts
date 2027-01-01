import type {
  DvrScheduleInput,
  DvrTimerRecord,
  DvrTimerStatus,
  EpgProgramEntry,
  LiveBroadcastExtension,
  LiveChannelDescriptor,
} from '@openwebclient/backend-contract/l1';
import type { JsonHttpRequest } from '@openwebclient/data-types/backend';
import type { MediaItem } from '@openwebclient/data-types/media';
import { readStr } from './l1Helpers.ts';

const toTimerStatus = (value: string): DvrTimerStatus => {
  switch (value) {
    case 'recording':
    case 'completed':
    case 'cancelled':
      return value;
    default:
      return 'scheduled';
  }
};

/** Dependencies required to expose `LiveBroadcastExtension` over Streaming OTT liveTv endpoints. */
export interface CreateStreamingOttLiveBroadcastDeps {
  readonly request: JsonHttpRequest;
  readonly liveTv: {
    getChannels(): Promise<ReadonlyArray<MediaItem>>;
    getGuide(opts?: { startIso?: string; endIso?: string }): Promise<ReadonlyArray<unknown>>;
  };
}

/** Creates an L1 `LiveBroadcastExtension` backed by Streaming OTT live channels, EPG, and DVR timers. */
export const createStreamingOttLiveBroadcastL1 = (
  deps: CreateStreamingOttLiveBroadcastDeps,
): LiveBroadcastExtension => {
  const { request, liveTv } = deps;

  return {
    async listChannels(): Promise<ReadonlyArray<LiveChannelDescriptor>> {
      const channels = await liveTv.getChannels();
      return channels.map((ch, idx) => ({
        id: ch.id,
        number: ch.number ?? String(idx + 1),
        name: ch.title,
        streamUrl: ch.streamUrl ?? '',
        ...(ch.posterUrl ? { logoUrl: ch.posterUrl } : {}),
      }));
    },
    async getEpgPrograms(query = {}): Promise<ReadonlyArray<EpgProgramEntry>> {
      const guide = await liveTv.getGuide({
        ...(query.from ? { startIso: query.from } : {}),
        ...(query.to ? { endIso: query.to } : {}),
      });
      return guide.map((prog, idx) => ({
        id: readStr(prog, 'id', `epg-${idx + 1}`),
        channelId: readStr(prog, 'channelId', readStr(prog, 'channel_id', query.channelId ?? '')),
        title: readStr(prog, 'title', 'Program'),
        startAt: readStr(prog, 'startAt', readStr(prog, 'start_at')),
        endAt: readStr(prog, 'endAt', readStr(prog, 'end_at')),
        ...(readStr(prog, 'synopsis') ? { synopsis: readStr(prog, 'synopsis') } : {}),
        ...(readStr(prog, 'category') ? { category: readStr(prog, 'category') } : {}),
      }));
    },
    async listDvrTimers(): Promise<ReadonlyArray<DvrTimerRecord>> {
      const data = await request<{ timers?: ReadonlyArray<unknown> }>('GET', '/content/v2/live/dvr/timers');
      const timers = Array.isArray(data.timers) ? data.timers : [];
      return timers.map((t, idx) => ({
        id: readStr(t, 'id', `timer-${idx + 1}`),
        channelId: readStr(t, 'channelId', readStr(t, 'channel_id')),
        ...(readStr(t, 'programId') ? { programId: readStr(t, 'programId') } : {}),
        title: readStr(t, 'title', 'Recording'),
        status: toTimerStatus(readStr(t, 'status', 'scheduled')),
        startAt: readStr(t, 'startAt', readStr(t, 'start_at')),
        endAt: readStr(t, 'endAt', readStr(t, 'end_at')),
      }));
    },
    async scheduleDvrTimer(input: DvrScheduleInput): Promise<DvrTimerRecord> {
      const res = await request<Record<string, unknown>>('POST', '/content/v2/live/dvr/timers', { body: input });
      return {
        id: readStr(res, 'id', `timer-${input.channelId}`),
        channelId: input.channelId,
        ...(input.programId ? { programId: input.programId } : {}),
        title: input.title,
        status: toTimerStatus(readStr(res, 'status', 'scheduled')),
        startAt: input.startAt,
        endAt: input.endAt,
      };
    },
    async cancelDvrTimer(timerId: string) {
      await request('DELETE', `/content/v2/live/dvr/timers/${encodeURIComponent(timerId)}`);
      return { cancelled: true, timerId };
    },
  };
};
