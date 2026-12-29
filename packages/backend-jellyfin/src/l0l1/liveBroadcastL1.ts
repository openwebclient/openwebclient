import type { PlaybackSourceDescriptor } from '@openwebclient/backend-contract/l0';
import type {
  DvrScheduleInput,
  DvrTimerRecord,
  EpgProgramEntry,
  LiveBroadcastExtension,
  LiveChannelDescriptor,
} from '@openwebclient/backend-contract/l1';
import type { MediaItem } from '@openwebclient/data-types/media';
import type { NormalizedEpgProgram } from '../domains/liveBroadcast.ts';

const readStr = (obj: unknown, key: string, fallback = ''): string => {
  if (!obj || typeof obj !== 'object') return fallback;
  const val = Reflect.get(obj, key);
  return typeof val === 'string' && val.length > 0 ? val : fallback;
};

/** Creates an L1 `LiveBroadcastExtension` over Jellyfin `liveTv` channels, EPG, and DVR timers. */
export const createJellyfinLiveBroadcastL1 = (liveTv: {
  getChannels(): Promise<MediaItem[]>;
  getGuide(opts?: { startIso?: string; endIso?: string; channelIds?: ReadonlyArray<string> }): Promise<NormalizedEpgProgram[]>;
  listTimers(): Promise<unknown[]>;
  scheduleTimer(input: { programId?: string; channelId?: string; name?: string; startDate?: string; endDate?: string }): Promise<unknown>;
  cancelTimer(timerId: string): Promise<{ cancelled: string }>;
  getChannelStreamDescriptor(channelId: string): PlaybackSourceDescriptor;
}): LiveBroadcastExtension => {
  return {
    async listChannels(): Promise<ReadonlyArray<LiveChannelDescriptor>> {
      const channels = await liveTv.getChannels();
      return channels.map((ch, idx) => ({
        id: ch.id,
        number: ch.number ?? String(idx + 1),
        name: ch.title,
        streamUrl: ch.streamUrl ?? liveTv.getChannelStreamDescriptor(ch.id).url,
        ...(ch.posterUrl ? { logoUrl: ch.posterUrl } : {}),
      }));
    },
    async getEpgPrograms(query = {}): Promise<ReadonlyArray<EpgProgramEntry>> {
      const guide = await liveTv.getGuide({
        ...(query.from ? { startIso: query.from } : {}),
        ...(query.to ? { endIso: query.to } : {}),
        ...(query.channelId ? { channelIds: [query.channelId] } : {}),
      });
      return guide.map((p) => ({
        id: p.id,
        channelId: p.channelId ?? query.channelId ?? '',
        title: p.title,
        startAt: p.startIso ?? '',
        endAt: p.endIso ?? '',
        ...(p.overview ? { synopsis: p.overview } : {}),
      }));
    },
    async listDvrTimers(): Promise<ReadonlyArray<DvrTimerRecord>> {
      const raw = await liveTv.listTimers();
      return raw.map((t) => ({
        id: readStr(t, 'Id') || readStr(t, 'id'),
        channelId: readStr(t, 'ChannelId') || readStr(t, 'channelId'),
        ...(readStr(t, 'ProgramId') ? { programId: readStr(t, 'ProgramId') } : {}),
        title: readStr(t, 'Name') || readStr(t, 'title', 'Recording'),
        status: 'scheduled',
        startAt: readStr(t, 'StartDate'),
        endAt: readStr(t, 'EndDate'),
      }));
    },
    async scheduleDvrTimer(input: DvrScheduleInput): Promise<DvrTimerRecord> {
      const res = await liveTv.scheduleTimer({
        ...(input.programId ? { programId: input.programId } : {}),
        channelId: input.channelId,
        name: input.title,
        startDate: input.startAt,
        endDate: input.endAt,
      });
      return {
        id: readStr(res, 'Id') || readStr(res, 'id', `timer-${input.channelId}`),
        channelId: input.channelId,
        ...(input.programId ? { programId: input.programId } : {}),
        title: input.title,
        status: 'scheduled',
        startAt: input.startAt,
        endAt: input.endAt,
      };
    },
    async cancelDvrTimer(timerId: string) {
      await liveTv.cancelTimer(timerId);
      return { cancelled: true, timerId };
    },
  };
};
