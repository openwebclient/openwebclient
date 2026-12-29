import type { SyncPlayEventKind, SyncPlayIncomingEvent, SyncPlayTransportState } from './types.ts';

const asRecord = (v: unknown): Record<string, unknown> | null => {
  return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v)) : null;
};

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

const mapGroupState = (raw: string | null): SyncPlayTransportState => {
  const lowered = String(raw || '').toLowerCase();
  if (lowered === 'playing' || lowered === 'unpause') return 'Playing';
  if (lowered === 'paused' || lowered === 'pause' || lowered === 'stop') return 'Paused';
  if (lowered === 'waiting' || lowered === 'buffering') return 'Buffering';
  return 'Idle';
};

const parseCommandPayload = (rec: Record<string, unknown>): SyncPlayIncomingEvent => {
  const cmd = readString(rec, 'Command') ?? '';
  const lowered = cmd.toLowerCase();
  const kind: SyncPlayEventKind = lowered === 'seek'
    ? 'Seek'
    : lowered === 'buffering' || lowered === 'waiting' ? 'Buffering' : 'PlayPause';

  const targetState: SyncPlayTransportState = lowered === 'unpause' || lowered === 'seek'
    ? 'Playing'
    : lowered === 'buffering' || lowered === 'waiting' ? 'Buffering' : 'Paused';
  const ticks = readNumber(rec, 'PositionTicks');

  return {
    kind,
    groupId: readString(rec, 'GroupId'),
    playlistItemId: readString(rec, 'PlaylistItemId'),
    targetState,
    ...(ticks !== undefined ? { positionTicks: ticks } : {}),
    whenIso: readString(rec, 'When') ?? readString(rec, 'EmittedAt'),
    reason: cmd || 'SyncPlayCommand',
  };
};

/** Parses raw Jellyfin `SyncPlayCommand` / `SyncPlayGroupUpdate` WS payloads into `SyncPlayIncomingEvent`. */
export const parseSyncPlaySocketPayload = (messageType: string, data: unknown): SyncPlayIncomingEvent | null => {
  const rec = asRecord(data);
  if (!rec) return null;
  if (messageType === 'SyncPlayCommand') return parseCommandPayload(rec);
  if (messageType !== 'SyncPlayGroupUpdate') return null;

  const inner = asRecord(Reflect.get(rec, 'Data'));
  const targetState = mapGroupState(readString(inner, 'State') ?? readString(rec, 'State'));
  const rawParticipants = inner ? Reflect.get(inner, 'Participants') : undefined;
  const participants = Array.isArray(rawParticipants) ? rawParticipants.filter((p): p is string => typeof p === 'string') : [];
  const ticks = readNumber(inner, 'PositionTicks') ?? readNumber(rec, 'PositionTicks');

  return {
    kind: targetState === 'Buffering' ? 'Buffering' : 'GroupUpdate',
    groupId: readString(rec, 'GroupId') ?? readString(inner, 'GroupId'),
    groupName: readString(inner, 'GroupName') ?? readString(rec, 'GroupName'),
    playlistItemId: readString(inner, 'PlaylistItemId') ?? readString(rec, 'PlaylistItemId'),
    targetState,
    ...(ticks !== undefined ? { positionTicks: ticks } : {}),
    whenIso: readString(inner, 'When') ?? readString(rec, 'When'),
    participants,
    reason: readString(inner, 'Reason') ?? readString(rec, 'Type') ?? 'GroupUpdate',
  };
};

/** Converts a `/SyncPlay/List` group record into a recovery `SyncPlayIncomingEvent`. */
export const mapGroupRecordToEvent = (group: Record<string, unknown>): SyncPlayIncomingEvent | null => {
  const id = Reflect.get(group, 'GroupId') ?? Reflect.get(group, 'Id') ?? Reflect.get(group, 'id');
  if (typeof id !== 'string' || !id) return null;

  const rawState = Reflect.get(group, 'State');
  const targetState = mapGroupState(typeof rawState === 'string' ? rawState : null);
  const rawTicks = Reflect.get(group, 'PositionTicks');
  const rawWhen = Reflect.get(group, 'LastUpdatedAt') ?? Reflect.get(group, 'When');

  const rawItem = Reflect.get(group, 'PlaylistItemId');
  const rawName = Reflect.get(group, 'GroupName') ?? Reflect.get(group, 'name');
  const rawParticipants = Reflect.get(group, 'Participants');
  const participants = Array.isArray(rawParticipants) ? rawParticipants.filter((p): p is string => typeof p === 'string') : [];

  return {
    kind: targetState === 'Buffering' ? 'Buffering' : 'GroupUpdate',
    groupId: id,
    groupName: typeof rawName === 'string' ? rawName : null,
    playlistItemId: typeof rawItem === 'string' ? rawItem : null,
    targetState,
    ...(typeof rawTicks === 'number' && Number.isFinite(rawTicks) ? { positionTicks: rawTicks } : {}),
    whenIso: typeof rawWhen === 'string' ? rawWhen : null,
    participants,
    reason: 'ReconnectRecovery',
  };
};
