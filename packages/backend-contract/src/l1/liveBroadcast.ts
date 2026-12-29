/** L1 capability identifier for Live TV channels, EPG schedules, DVR timers, and live chat. */
export const LIVE_BROADCAST_CAPABILITY = 'liveBroadcast' as const;

/** Linear broadcast or FAST channel descriptor. */
export interface LiveChannelDescriptor {
  readonly id: string;
  readonly number: string;
  readonly name: string;
  readonly streamUrl: string;
  readonly logoUrl?: string;
  readonly isHd?: boolean;
}

/** Electronic Program Guide schedule slot for a live channel. */
export interface EpgProgramEntry {
  readonly id: string;
  readonly channelId: string;
  readonly title: string;
  readonly startAt: string;
  readonly endAt: string;
  readonly synopsis?: string;
  readonly category?: string;
}

/** Lifecycle status of a scheduled DVR recording timer. */
export type DvrTimerStatus = 'scheduled' | 'recording' | 'completed' | 'cancelled';

/** Persisted DVR recording timer record. */
export interface DvrTimerRecord {
  readonly id: string;
  readonly channelId: string;
  readonly programId?: string;
  readonly title: string;
  readonly status: DvrTimerStatus;
  readonly startAt: string;
  readonly endAt: string;
}

/** Input payload for scheduling a new DVR recording timer. */
export interface DvrScheduleInput {
  readonly channelId: string;
  readonly programId?: string;
  readonly title: string;
  readonly startAt: string;
  readonly endAt: string;
}

/** Real-time chat message emitted on a live broadcast stream. */
export interface LiveChatMessage {
  readonly id: string;
  readonly channelId: string;
  readonly author: string;
  readonly text: string;
  readonly sentAt: string;
}

/** Opt-in L1 extension for Live TV channels, EPG guide queries, DVR timers, and live chat. */
export interface LiveBroadcastExtension {
  listChannels(): Promise<ReadonlyArray<LiveChannelDescriptor>>;
  getEpgPrograms(query?: {
    readonly channelId?: string;
    readonly from?: string;
    readonly to?: string;
  }): Promise<ReadonlyArray<EpgProgramEntry>>;
  listDvrTimers(): Promise<ReadonlyArray<DvrTimerRecord>>;
  scheduleDvrTimer(input: DvrScheduleInput): Promise<DvrTimerRecord>;
  cancelDvrTimer(timerId: string): Promise<{ readonly cancelled: boolean; readonly timerId: string }>;
  subscribeChatStream?(channelId: string, onMessage: (message: LiveChatMessage) => void): () => void;
  sendChatMessage?(channelId: string, text: string): Promise<LiveChatMessage>;
}

/** Runtime guard verifying whether `value` implements `LiveBroadcastExtension`. */
export const isLiveBroadcastExtension = (value: unknown): value is LiveBroadcastExtension => {
  if (!value || typeof value !== 'object') return false;
  return (
    typeof Reflect.get(value, 'listChannels') === 'function' &&
    typeof Reflect.get(value, 'getEpgPrograms') === 'function' &&
    typeof Reflect.get(value, 'listDvrTimers') === 'function' &&
    typeof Reflect.get(value, 'scheduleDvrTimer') === 'function' &&
    typeof Reflect.get(value, 'cancelDvrTimer') === 'function'
  );
};
