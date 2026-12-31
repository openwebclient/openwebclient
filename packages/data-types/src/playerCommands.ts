/**
 * Canonical `sbc-player-action` command identifiers emitted by `<sbc-video-player>`,
 * `TheaterController`, and consumed by host playback controllers.
 */
export const PLAYER_COMMAND = /*#__PURE__*/ Object.freeze({
  TOGGLE_PLAY: 'toggle-play',
  SEEK: 'seek',
  SEEK_BACK: 'seek-back',
  SEEK_FORWARD: 'seek-forward',
  FRAME_STEP: 'frame-step',
  JUMP_LIVE: 'jump-live',
  SKIP: 'skip',
  UNDO_SKIP: 'undo-skip',
  SET_AUDIO: 'set-audio',
  SET_SUBTITLE: 'set-subtitle',
  SET_RATE: 'set-rate',
  SET_QUALITY: 'set-quality',
  REPLAY: 'replay',
  PLAY_NEXT: 'play-next',
  DOWNLOAD: 'download',
  RETRY_STREAM: 'retry-stream',
  DISMISS_UPNEXT: 'dismiss-upnext',
  TOGGLE_THEATER: 'toggle-theater',
} as const);

/** Union of all canonical `sbc-player-action` command strings. */
export type PlayerCommand = (typeof PLAYER_COMMAND)[keyof typeof PLAYER_COMMAND];

/** Immutable list of all canonical `sbc-player-action` command strings. */
export const PLAYER_COMMANDS: readonly PlayerCommand[] = /*#__PURE__*/ Object.freeze(
  Object.values(PLAYER_COMMAND),
);

const PLAYER_COMMAND_SET: ReadonlySet<string> = new Set<string>(PLAYER_COMMANDS);

/** Type guard checking whether an unknown value is a canonical `PlayerCommand`. */
export const isPlayerCommand = (value: unknown): value is PlayerCommand =>
  typeof value === 'string' && PLAYER_COMMAND_SET.has(value);
