import {
  DEFAULT_COMMAND_DESCRIPTOR,
  JELLYFIN_SYNCPLAY_MESSAGE_TYPE,
  SYNCPLAY_COMMAND_REGISTRY,
  SYNCPLAY_EVENT_KIND,
  SYNCPLAY_EVENT_REASON,
  SYNCPLAY_GROUP_STATE_REGISTRY,
  SYNCPLAY_TRANSPORT_STATE,
} from './constants.ts';
import type { SyncPlayIncomingEvent, SyncPlayTransportState } from './types.ts';

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v)) : null;

const readString = (obj: Record<string, unknown> | null, key: string): string | null => {
  if (!obj) return null;
  const val = Reflect.get(obj, key);
  return typeof val === 'string' && val.length > 0 ? val : null;
};

const readNumber = (obj: Record<string, unknown> | null, key: string): number | undefined => {
  if (!obj) return undefined;
  const val = Reflect.get(obj, key);
  return typeof val === 'number' && Number.isFinite(val) ? val : undefined;
};

const readParticipants = (obj: Record<string, unknown> | null): string[] => {
  const raw = obj ? Reflect.get(obj, 'Participants') : undefined;
  return Array.isArray(raw) ? raw.filter((p): p is string => typeof p === 'string') : [];
};

const mapGroupState = (raw: string | null): SyncPlayTransportState => {
  const lowered = String(raw || '').toLowerCase();
  return Object.hasOwn(SYNCPLAY_GROUP_STATE_REGISTRY, lowered)
    ? SYNCPLAY_GROUP_STATE_REGISTRY[lowered] ?? SYNCPLAY_TRANSPORT_STATE.IDLE
    : SYNCPLAY_TRANSPORT_STATE.IDLE;
};

const buildGroupEvent = (fields: {
  groupId: string | null;
  groupName: string | null;
  playlistItemId: string | null;
  targetState: SyncPlayTransportState;
  positionTicks: number | undefined;
  whenIso: string | null;
  participants: string[];
  reason: string;
}): SyncPlayIncomingEvent => ({
  kind: fields.targetState === SYNCPLAY_TRANSPORT_STATE.BUFFERING ? SYNCPLAY_EVENT_KIND.BUFFERING : SYNCPLAY_EVENT_KIND.GROUP_UPDATE,
  groupId: fields.groupId,
  groupName: fields.groupName,
  playlistItemId: fields.playlistItemId,
  targetState: fields.targetState,
  ...(fields.positionTicks !== undefined ? { positionTicks: fields.positionTicks } : {}),
  whenIso: fields.whenIso,
  participants: fields.participants,
  reason: fields.reason,
});

const parseCommandPayload = (rec: Record<string, unknown>): SyncPlayIncomingEvent => {
  const cmd = readString(rec, 'Command') ?? '';
  const lowered = cmd.toLowerCase();
  const desc = Object.hasOwn(SYNCPLAY_COMMAND_REGISTRY, lowered)
    ? SYNCPLAY_COMMAND_REGISTRY[lowered] ?? DEFAULT_COMMAND_DESCRIPTOR
    : DEFAULT_COMMAND_DESCRIPTOR;
  const ticks = readNumber(rec, 'PositionTicks');

  return {
    kind: desc.kind,
    groupId: readString(rec, 'GroupId'),
    playlistItemId: readString(rec, 'PlaylistItemId'),
    targetState: desc.targetState,
    ...(ticks !== undefined ? { positionTicks: ticks } : {}),
    whenIso: readString(rec, 'When') ?? readString(rec, 'EmittedAt'),
    reason: cmd || JELLYFIN_SYNCPLAY_MESSAGE_TYPE.COMMAND,
  };
};

/** Parses raw Jellyfin `SyncPlayCommand` / `SyncPlayGroupUpdate` WS payloads into `SyncPlayIncomingEvent`. */
export const parseSyncPlaySocketPayload = (messageType: string, data: unknown): SyncPlayIncomingEvent | null => {
  const rec = asRecord(data);
  if (!rec) return null;
  if (messageType === JELLYFIN_SYNCPLAY_MESSAGE_TYPE.COMMAND) return parseCommandPayload(rec);
  if (messageType !== JELLYFIN_SYNCPLAY_MESSAGE_TYPE.GROUP_UPDATE) return null;

  const inner = asRecord(Reflect.get(rec, 'Data'));
  return buildGroupEvent({
    groupId: readString(rec, 'GroupId') ?? readString(inner, 'GroupId'),
    groupName: readString(inner, 'GroupName') ?? readString(rec, 'GroupName'),
    playlistItemId: readString(inner, 'PlaylistItemId') ?? readString(rec, 'PlaylistItemId'),
    targetState: mapGroupState(readString(inner, 'State') ?? readString(rec, 'State')),
    positionTicks: readNumber(inner, 'PositionTicks') ?? readNumber(rec, 'PositionTicks'),
    whenIso: readString(inner, 'When') ?? readString(rec, 'When'),
    participants: readParticipants(inner),
    reason: readString(inner, 'Reason') ?? readString(rec, 'Type') ?? SYNCPLAY_EVENT_REASON.GROUP_UPDATE,
  });
};

/** Converts a `/SyncPlay/List` group record into a recovery `SyncPlayIncomingEvent`. */
export const mapGroupRecordToEvent = (group: Record<string, unknown>): SyncPlayIncomingEvent | null => {
  const id = readString(group, 'GroupId') ?? readString(group, 'Id') ?? readString(group, 'id');
  if (!id) return null;

  return buildGroupEvent({
    groupId: id,
    groupName: readString(group, 'GroupName') ?? readString(group, 'name'),
    playlistItemId: readString(group, 'PlaylistItemId'),
    targetState: mapGroupState(readString(group, 'State')),
    positionTicks: readNumber(group, 'PositionTicks'),
    whenIso: readString(group, 'LastUpdatedAt') ?? readString(group, 'When'),
    participants: readParticipants(group),
    reason: SYNCPLAY_EVENT_REASON.RECONNECT_RECOVERY,
  });
};
