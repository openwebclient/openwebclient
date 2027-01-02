import type { EventBus } from '@openwebclient/data-types/runtime';

const CAST_EVENT = /*#__PURE__*/ Object.freeze({
  SESSIONS_UPDATED: 'cast:sessions-updated',
  TARGET_SELECTED: 'cast:target-selected',
  COMMAND_SENT: 'cast:command-sent',
} as const);

const CAST_COMMAND = /*#__PURE__*/ Object.freeze({
  PLAY_ITEM: 'playItem',
} as const);

/** Structural backend contract required to discover remote cast targets and dispatch commands. */
export interface CastBackendLike {
  id?: string;
  capabilities?: { remoteCast?: boolean };
  sessions: {
    listRemoteSessions(): Promise<Array<Record<string, unknown>>>;
    sendRemoteCommand(args: {
      sessionId: string;
      command: string;
      itemId?: string;
    }): Promise<unknown>;
  };
}

export const createCastController = ({
  backend,
  eventBus = null,
}: {
  backend?: CastBackendLike;
  eventBus?: EventBus | null;
} = {}) => {
  let sessions: Array<Record<string, unknown>> = [];
  let selectedSessionId: string | null = null;

  const emit = (type: string, detail: Record<string, unknown> = {}): void => {
    if (eventBus) {
      eventBus.emit(type, {
        selectedSessionId,
        sessions: sessions.slice(),
        ...detail,
      });
    }
  };

  const discoverSessions = async () => {
    if (!backend?.capabilities?.remoteCast) {
      sessions = [];
      return [];
    }
    sessions = await backend.sessions.listRemoteSessions();
    emit(CAST_EVENT.SESSIONS_UPDATED);
    return sessions.slice();
  };

  const selectTarget = (sessionId: string | null) => {
    selectedSessionId = sessionId;
    emit(CAST_EVENT.TARGET_SELECTED, { sessionId });
    return selectedSessionId;
  };

  const castItem = async (itemId: string, sessionId: string | null = selectedSessionId) => {
    if (!backend?.capabilities?.remoteCast) {
      throw new Error(`Backend "${backend?.id ?? 'unknown'}" does not support remote casting.`);
    }
    if (!sessionId) throw new Error('Select a target cast session first.');

    const res = await backend.sessions.sendRemoteCommand({
      sessionId,
      command: CAST_COMMAND.PLAY_ITEM,
      itemId,
    });

    sessions = await backend.sessions.listRemoteSessions();
    emit(CAST_EVENT.COMMAND_SENT, { sessionId, command: CAST_COMMAND.PLAY_ITEM, itemId });
    return res;
  };

  const sendCommand = async (command: string, sessionId: string | null = selectedSessionId) => {
    if (!backend) throw new Error('Cast backend is not configured.');
    if (!sessionId) throw new Error('Select a target cast session first.');
    const res = await backend.sessions.sendRemoteCommand({ sessionId, command });
    emit(CAST_EVENT.COMMAND_SENT, { sessionId, command });
    return res;
  };

  return Object.freeze({
    getState: () => ({
      supported: Boolean(backend?.capabilities?.remoteCast),
      selectedSessionId,
      sessions: sessions.slice(),
    }),
    discoverSessions,
    selectTarget,
    castItem,
    sendCommand,
  });
};
