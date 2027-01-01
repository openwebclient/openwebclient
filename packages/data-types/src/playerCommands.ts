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

/** Canonical UI/controller surfaces that can initiate media playback. */
export const PLAY_ITEM_SOURCE = /*#__PURE__*/ Object.freeze({
  HERO: 'hero',
  DETAILS: 'details',
  DETAILS_EPISODE: 'details-episode',
  LIVE_TV: 'live-tv',
  PLAYER: 'player',
  TOUR: 'tour',
} as const);

/** Union of all canonical `PLAY_ITEM_SOURCE` values. */
export type PlayItemSource = (typeof PLAY_ITEM_SOURCE)[keyof typeof PLAY_ITEM_SOURCE];

/** Immutable list of all canonical `PlayItemSource` values. */
export const PLAY_ITEM_SOURCES: readonly PlayItemSource[] = /*#__PURE__*/ Object.freeze(
  Object.values(PLAY_ITEM_SOURCE),
);

const PLAY_ITEM_SOURCE_SET: ReadonlySet<string> = new Set<string>(PLAY_ITEM_SOURCES);

/** Type guard checking whether an unknown value is a canonical `PlayItemSource`. */
export const isPlayItemSource = (value: unknown): value is PlayItemSource =>
  typeof value === 'string' && PLAY_ITEM_SOURCE_SET.has(value);

/** Canonical UI/controller surfaces that can initiate offline media downloads. */
export const DOWNLOAD_ITEM_SOURCE = /*#__PURE__*/ Object.freeze({
  DETAILS: 'details',
  PLAYER: 'player',
} as const);

/** Union of all canonical `DOWNLOAD_ITEM_SOURCE` values. */
export type DownloadItemSource = (typeof DOWNLOAD_ITEM_SOURCE)[keyof typeof DOWNLOAD_ITEM_SOURCE];

/** Immutable list of all canonical `DownloadItemSource` values. */
export const DOWNLOAD_ITEM_SOURCES: readonly DownloadItemSource[] = /*#__PURE__*/ Object.freeze(
  Object.values(DOWNLOAD_ITEM_SOURCE),
);

const DOWNLOAD_ITEM_SOURCE_SET: ReadonlySet<string> = new Set<string>(DOWNLOAD_ITEM_SOURCES);

/** Type guard checking whether an unknown value is a canonical `DownloadItemSource`. */
export const isDownloadItemSource = (value: unknown): value is DownloadItemSource =>
  typeof value === 'string' && DOWNLOAD_ITEM_SOURCE_SET.has(value);
