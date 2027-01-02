import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Typed i18n label keys for `@openwebclient/ui-player-chrome` live & SyncPlay components. */
export const LIVE_LABEL_KEY = /*#__PURE__*/ Object.freeze({
  COUNTDOWN_STARTS_IN_PREFIX: 'playerChrome.live.countdownStartsInPrefix',
  COUNTDOWN_LIVE_NOW: 'playerChrome.live.countdownLiveNow',
  COUNTDOWN_ENDED: 'playerChrome.live.countdownEnded',
  COUNTDOWN_WATCH_LIVE: 'playerChrome.live.countdownWatchLive',
  COUNTDOWN_BACK_TO_GUIDE: 'playerChrome.live.countdownBackToGuide',
  TV_STATUS_INITIAL: 'playerChrome.live.tvStatusInitial',
  TV_STATUS_IMPORTED_PREFIX: 'playerChrome.live.tvStatusImportedPrefix',
  TV_STATUS_IMPORTED_MID: 'playerChrome.live.tvStatusImportedMid',
  TV_STATUS_NO_STREAMS_PREFIX: 'playerChrome.live.tvStatusNoStreamsPrefix',
  TV_STATUS_LOADING_PREFIX: 'playerChrome.live.tvStatusLoadingPrefix',
  TV_STATUS_FAILED_PREFIX: 'playerChrome.live.tvStatusFailedPrefix',
  TV_TITLE: 'playerChrome.live.tvTitle',
  TV_SUBTITLE: 'playerChrome.live.tvSubtitle',
  TV_URL_PLACEHOLDER: 'playerChrome.live.tvUrlPlaceholder',
  TV_URL_ARIA: 'playerChrome.live.tvUrlAria',
  TV_LOAD_M3U: 'playerChrome.live.tvLoadM3u',
  TV_OPEN_M3U: 'playerChrome.live.tvOpenM3u',
  TV_LIVE_PILL: 'playerChrome.live.tvLivePill',
  TV_TUNING: 'playerChrome.live.tvTuning',
  TV_TUNE_LIVE: 'playerChrome.live.tvTuneLive',
  TV_RECORD: 'playerChrome.live.tvRecord',
  TV_TIMERS_HEADING: 'playerChrome.live.tvTimersHeading',
  TV_SCHEDULED: 'playerChrome.live.tvScheduled',
  TV_CANCEL: 'playerChrome.live.tvCancel',
  SYNCPLAY_TITLE: 'playerChrome.live.syncPlayTitle',
  SYNCPLAY_UNSUPPORTED: 'playerChrome.live.syncPlayUnsupported',
  SYNCPLAY_ACTIVE_ROOM_PREFIX: 'playerChrome.live.syncPlayActiveRoomPrefix',
  SYNCPLAY_MEMBERS_PREFIX: 'playerChrome.live.syncPlayMembersPrefix',
  SYNCPLAY_PLAY: 'playerChrome.live.syncPlayPlay',
  SYNCPLAY_PAUSE: 'playerChrome.live.syncPlayPause',
  SYNCPLAY_LEAVE: 'playerChrome.live.syncPlayLeave',
  SYNCPLAY_CREATE: 'playerChrome.live.syncPlayCreate',
  SYNCPLAY_JOIN_PREFIX: 'playerChrome.live.syncPlayJoinPrefix',
} as const);

export type LiveLabelKey = (typeof LIVE_LABEL_KEY)[keyof typeof LIVE_LABEL_KEY];
export const LIVE_LABEL_KEYS: readonly LiveLabelKey[] = freezeEnumValues(LIVE_LABEL_KEY);
export const isLiveLabelKey = createEnumGuard(LIVE_LABEL_KEYS);

/** Optional translator callback for live & SyncPlay UI copy catalogs. */
export type LiveCopyTranslator = (key: LiveLabelKey) => string | undefined;
