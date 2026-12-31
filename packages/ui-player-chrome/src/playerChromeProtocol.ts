/** Canonical `sbc-*` and `play-next` DOM events emitted by `@openwebclient/ui-player-chrome`. */
export const PLAYER_CHROME_EVENT = /*#__PURE__*/ Object.freeze({
  PLAYER_ACTION: 'sbc-player-action',
  SOURCE_LOADED: 'sbc-source-loaded',
  DRAWER_CLOSE: 'sbc-drawer-close',
  SEASON_CHANGE: 'sbc-season-change',
  EPISODE_SELECT: 'sbc-episode-select',
  SUBTITLE_STYLE_CHANGE: 'sbc-subtitle-style-change',
  LIVETV_ACTION: 'sbc-livetv-action',
  LIVE_READY: 'sbc-live-ready',
  LIVE_ENDED: 'sbc-live-ended',
  LIVE_COUNTDOWN_ACTION: 'sbc-live-countdown-action',
  SYNCPLAY_ACTION: 'sbc-syncplay-action',
  AUDIO_ACTION: 'sbc-audio-action',
  CAST_ACTION: 'sbc-cast-action',
  ENDSLATE_ACTION: 'sbc-endslate-action',
  PLAY_NEXT: 'play-next',
} as const);

/** Canonical keyboard `.key` constants handled by `@openwebclient/ui-player-chrome`. */
export const PLAYER_CHROME_KEY = /*#__PURE__*/ Object.freeze({
  ESCAPE: 'Escape',
  ENTER: 'Enter',
  SPACE: ' ',
} as const);

/** Canonical observed attribute names for `<sbc-episode-drawer>`. */
export const EPISODE_DRAWER_ATTR = /*#__PURE__*/ Object.freeze({
  OPEN: 'open',
  ACTIVE_SEASON_NUMBER: 'active-season-number',
  CURRENT_EPISODE_ID: 'current-episode-id',
  LOADING: 'loading',
  ERROR_MESSAGE: 'error-message',
} as const);

/** Ordered `observedAttributes` array for `<sbc-episode-drawer>`. */
export const EPISODE_DRAWER_OBSERVED_ATTRS: readonly string[] = /*#__PURE__*/ Object.freeze(
  Object.values(EPISODE_DRAWER_ATTR),
);

/** Canonical `data-*` attribute hooks read/written by `@openwebclient/ui-player-chrome`. */
export const PLAYER_CHROME_DATA_ATTR = /*#__PURE__*/ Object.freeze({
  FULLSCREEN: 'data-fullscreen',
  THEATER: 'data-theater',
  ACTION: 'data-action',
  CMD: 'data-cmd',
  PROP: 'data-prop',
  PAGE: 'data-page',
  REC_ID: 'data-rec-id',
  NEXT_EPISODE_CARD: 'data-next-episode-card',
  NEXT_EPISODE_ACTION: 'data-next-episode-action',
  NEXT_EPISODE_ACTIVE: 'data-active',
  NEXT_EPISODE_ITEM_KEY: 'data-item-key',
} as const);
