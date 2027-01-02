/** Frozen domain enum of SyncPlay WebSocket event kinds reconciled against the local media clock. */
export const SYNCPLAY_EVENT_KIND = /*#__PURE__*/ Object.freeze({
  PLAY_PAUSE: 'PlayPause',
  SEEK: 'Seek',
  BUFFERING: 'Buffering',
  GROUP_UPDATE: 'GroupUpdate',
} as const);

/** Frozen domain enum of canonical SyncPlay group transport states. */
export const SYNCPLAY_TRANSPORT_STATE = /*#__PURE__*/ Object.freeze({
  PLAYING: 'Playing',
  PAUSED: 'Paused',
  BUFFERING: 'Buffering',
  IDLE: 'Idle',
} as const);

/** Frozen domain enum of deterministic SyncPlay local player correction actions. */
export const SYNCPLAY_RECONCILE_ACTION = /*#__PURE__*/ Object.freeze({
  NONE: 'none',
  PLAY: 'play',
  PAUSE: 'pause',
  BUFFER_WAIT: 'buffer-wait',
  SEEK: 'seek',
  PLAYBACK_RATE: 'playback-rate',
} as const);

/** Frozen Jellyfin WebSocket message types handled by SyncPlay reconciliation. */
export const JELLYFIN_SYNCPLAY_MESSAGE_TYPE = /*#__PURE__*/ Object.freeze({
  COMMAND: 'SyncPlayCommand',
  GROUP_UPDATE: 'SyncPlayGroupUpdate',
} as const);

/** Frozen Jellyfin SyncPlay command tokens normalized from `SyncPlayCommand.Command`. */
export const JELLYFIN_SYNCPLAY_COMMAND = /*#__PURE__*/ Object.freeze({
  SEEK: 'seek',
  UNPAUSE: 'unpause',
  PAUSE: 'pause',
  STOP: 'stop',
  BUFFERING: 'buffering',
  WAITING: 'waiting',
} as const);

/** Frozen Jellyfin SyncPlay group state tokens normalized from `SyncPlayGroupUpdate.Data.State`. */
export const JELLYFIN_SYNCPLAY_STATE_TOKEN = /*#__PURE__*/ Object.freeze({
  PLAYING: 'playing',
  PAUSED: 'paused',
} as const);

/** Frozen SyncPlay event reasons emitted when parsing WS updates or reconnect recovery snapshots. */
export const SYNCPLAY_EVENT_REASON = /*#__PURE__*/ Object.freeze({
  GROUP_UPDATE: 'GroupUpdate',
  RECONNECT_RECOVERY: 'ReconnectRecovery',
} as const);

/** Coupled descriptor mapping a normalized SyncPlay command token to `{ kind, targetState }`. */
export interface SyncPlayCommandDescriptor {
  readonly kind: (typeof SYNCPLAY_EVENT_KIND)[keyof typeof SYNCPLAY_EVENT_KIND];
  readonly targetState: (typeof SYNCPLAY_TRANSPORT_STATE)[keyof typeof SYNCPLAY_TRANSPORT_STATE];
}

/** Fallback SyncPlay command descriptor for pause/stop/unknown commands. */
export const DEFAULT_COMMAND_DESCRIPTOR: SyncPlayCommandDescriptor = Object.freeze({
  kind: SYNCPLAY_EVENT_KIND.PLAY_PAUSE,
  targetState: SYNCPLAY_TRANSPORT_STATE.PAUSED,
});

/** Frozen registry coupling normalized SyncPlay commands to event kinds and transport states. */
export const SYNCPLAY_COMMAND_REGISTRY: Readonly<Record<string, SyncPlayCommandDescriptor>> = Object.freeze({
  [JELLYFIN_SYNCPLAY_COMMAND.SEEK]: Object.freeze({ kind: SYNCPLAY_EVENT_KIND.SEEK, targetState: SYNCPLAY_TRANSPORT_STATE.PLAYING }),
  [JELLYFIN_SYNCPLAY_COMMAND.UNPAUSE]: Object.freeze({ kind: SYNCPLAY_EVENT_KIND.PLAY_PAUSE, targetState: SYNCPLAY_TRANSPORT_STATE.PLAYING }),
  [JELLYFIN_SYNCPLAY_COMMAND.PAUSE]: DEFAULT_COMMAND_DESCRIPTOR,
  [JELLYFIN_SYNCPLAY_COMMAND.STOP]: DEFAULT_COMMAND_DESCRIPTOR,
  [JELLYFIN_SYNCPLAY_COMMAND.BUFFERING]: Object.freeze({ kind: SYNCPLAY_EVENT_KIND.BUFFERING, targetState: SYNCPLAY_TRANSPORT_STATE.BUFFERING }),
  [JELLYFIN_SYNCPLAY_COMMAND.WAITING]: Object.freeze({ kind: SYNCPLAY_EVENT_KIND.BUFFERING, targetState: SYNCPLAY_TRANSPORT_STATE.BUFFERING }),
});

/** Frozen registry mapping normalized Jellyfin SyncPlay group state strings to `SyncPlayTransportState`. */
export const SYNCPLAY_GROUP_STATE_REGISTRY: Readonly<
  Record<string, (typeof SYNCPLAY_TRANSPORT_STATE)[keyof typeof SYNCPLAY_TRANSPORT_STATE]>
> = Object.freeze({
  [JELLYFIN_SYNCPLAY_STATE_TOKEN.PLAYING]: SYNCPLAY_TRANSPORT_STATE.PLAYING,
  [JELLYFIN_SYNCPLAY_COMMAND.UNPAUSE]: SYNCPLAY_TRANSPORT_STATE.PLAYING,
  [JELLYFIN_SYNCPLAY_STATE_TOKEN.PAUSED]: SYNCPLAY_TRANSPORT_STATE.PAUSED,
  [JELLYFIN_SYNCPLAY_COMMAND.PAUSE]: SYNCPLAY_TRANSPORT_STATE.PAUSED,
  [JELLYFIN_SYNCPLAY_COMMAND.STOP]: SYNCPLAY_TRANSPORT_STATE.PAUSED,
  [JELLYFIN_SYNCPLAY_COMMAND.WAITING]: SYNCPLAY_TRANSPORT_STATE.BUFFERING,
  [JELLYFIN_SYNCPLAY_COMMAND.BUFFERING]: SYNCPLAY_TRANSPORT_STATE.BUFFERING,
});
