import type { EventBus } from '@openwebclient/data-types/runtime';
import {
  computeExpectedPositionSec,
  mapGroupRecordToEvent,
  parseSyncPlaySocketPayload,
  reconcileSyncPlayState,
  TICKS_PER_SECOND,
} from './syncplay/math.ts';
import {
  JELLYFIN_SYNCPLAY_EVENT,
  JELLYFIN_SYNCPLAY_EVENTS,
  isJellyfinSyncPlayEvent,
  type JellyfinSyncPlayEvent,
} from './syncplay/events.ts';
import type {
  SyncPlayClockSnapshot,
  SyncPlayEventKind,
  SyncPlayIncomingEvent,
  SyncPlayReconcileConfig,
  SyncPlayReconcilePlan,
  SyncPlayRoomState,
  SyncPlayTransportState,
} from './syncplay/types.ts';

export {
  JELLYFIN_SYNCPLAY_EVENT,
  JELLYFIN_SYNCPLAY_EVENTS,
  computeExpectedPositionSec,
  isJellyfinSyncPlayEvent,
  parseSyncPlaySocketPayload,
  reconcileSyncPlayState,
};
export type {
  JellyfinSyncPlayEvent,
  SyncPlayClockSnapshot,
  SyncPlayEventKind,
  SyncPlayIncomingEvent,
  SyncPlayReconcileConfig,
  SyncPlayReconcilePlan,
  SyncPlayRoomState,
  SyncPlayTransportState,
};

const initialRoomState = (groupId: string | null = null): SyncPlayRoomState => {
  return {
    groupId, groupName: null, state: 'Idle', playlistItemId: null,
    positionTicks: 0, whenIso: null, lastUpdatedMs: 0, participants: [], pendingBuffering: false,
  };
};

/** Creates a stateful SyncPlay session reconciler with deterministic reconnect room recovery. */
export const createSyncPlayReconciler = ({
  groupId = null,
  config = {},
  nowFn = () => Date.now(),
}: {
  groupId?: string | null;
  config?: SyncPlayReconcileConfig;
  nowFn?: () => number;
} = {}) => {
  let room: SyncPlayRoomState = initialRoomState(groupId);

  const reconcile = (event: SyncPlayIncomingEvent, clock: SyncPlayClockSnapshot): SyncPlayReconcilePlan => {
    const plan = reconcileSyncPlayState(event, { ...clock, nowMs: clock.nowMs ?? nowFn() }, config);
    room = {
      groupId: event.groupId ?? room.groupId,
      groupName: event.groupName ?? room.groupName,
      state: plan.targetState,
      playlistItemId: event.playlistItemId ?? room.playlistItemId,
      positionTicks: event.positionTicks ?? Math.round(plan.targetPositionSec * TICKS_PER_SECOND),
      whenIso: event.whenIso ?? room.whenIso,
      lastUpdatedMs: clock.nowMs ?? nowFn(),
      participants: event.participants ? [...event.participants] : room.participants,
      pendingBuffering: plan.targetState === 'Buffering',
    };
    return plan;
  };

  const handleSocketMessage = (messageType: string, data: unknown, clock: SyncPlayClockSnapshot): SyncPlayReconcilePlan | null => {
    const event = parseSyncPlaySocketPayload(messageType, data);
    if (!event) return null;
    if (room.groupId && event.groupId && event.groupId !== room.groupId) return null;
    return reconcile(event, clock);
  };

  const syncFromGroupList = (groups: ReadonlyArray<Record<string, unknown>>, clock: SyncPlayClockSnapshot): SyncPlayReconcilePlan | null => {
    const events = groups.map(mapGroupRecordToEvent).filter((e): e is SyncPlayIncomingEvent => e !== null);
    const matched = room.groupId ? events.find((e) => e.groupId === room.groupId) : events[0];
    return matched ? reconcile(matched, clock) : null;
  };

  return {
    getRoomState: (): SyncPlayRoomState => ({ ...room, participants: [...room.participants] }),
    setGroupId(nextGroupId: string | null): void { room = { ...room, groupId: nextGroupId }; },
    reconcile,
    handleSocketMessage,
    syncFromGroupList,
    async recoverOnReconnect({ listGroups, getClock }: { listGroups: () => Promise<ReadonlyArray<Record<string, unknown>>>; getClock: () => SyncPlayClockSnapshot }) {
      return syncFromGroupList(await listGroups(), getClock());
    },
    reset(): void { room = initialRoomState(null); },
  };
};

/** Binds `EventBus` `jellyfin:syncplay` & reconnect `jellyfin:socket-open` events to a reconciler. */
export const bindSyncPlaySocket = ({
  eventBus,
  listGroups,
  getClock,
  groupId = null,
  config = {},
  onPlan,
}: {
  eventBus: EventBus;
  listGroups: () => Promise<ReadonlyArray<Record<string, unknown>>>;
  getClock: () => SyncPlayClockSnapshot;
  groupId?: string | null;
  config?: SyncPlayReconcileConfig;
  onPlan?: (plan: SyncPlayReconcilePlan) => void;
}) => {
  const reconciler = createSyncPlayReconciler({ groupId, config });

  const offSyncPlay = eventBus.on(JELLYFIN_SYNCPLAY_EVENT.SYNCPLAY, (payload) => {
    if (!payload || typeof payload !== 'object') return;
    const type = Reflect.get(payload, 'type');
    if (typeof type !== 'string') return;
    const plan = reconciler.handleSocketMessage(type, Reflect.get(payload, 'data'), getClock());
    if (plan) { eventBus.emit(JELLYFIN_SYNCPLAY_EVENT.SYNCPLAY_PLAN, plan); onPlan?.(plan); }
  });

  const offOpen = eventBus.on(JELLYFIN_SYNCPLAY_EVENT.SOCKET_OPEN, (payload) => {
    if (!Boolean(payload && typeof payload === 'object' && Reflect.get(payload, 'isReconnect'))) return;
    void reconciler.recoverOnReconnect({ listGroups, getClock }).then((plan) => {
      if (plan) {
        eventBus.emit(JELLYFIN_SYNCPLAY_EVENT.SYNCPLAY_RESYNC, plan);
        eventBus.emit(JELLYFIN_SYNCPLAY_EVENT.SYNCPLAY_PLAN, plan);
        onPlan?.(plan);
      }
    }).catch(() => undefined);
  });

  return { reconciler, dispose(): void { offSyncPlay(); offOpen(); } };
};
