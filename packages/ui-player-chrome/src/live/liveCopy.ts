import {
  LIVE_LABEL_KEY,
  LIVE_LABEL_KEYS,
  isLiveLabelKey,
  type LiveCopyTranslator,
  type LiveLabelKey,
} from './liveLabelKeys.ts';

export {
  LIVE_LABEL_KEY,
  LIVE_LABEL_KEYS,
  isLiveLabelKey,
  type LiveCopyTranslator,
  type LiveLabelKey,
};

/** Default English UI copy for `@openwebclient/ui-player-chrome` live & SyncPlay components. */
export const DEFAULT_LIVE_LABELS: Readonly<Record<LiveLabelKey, string>> = /*#__PURE__*/ Object.freeze({
  [LIVE_LABEL_KEY.COUNTDOWN_STARTS_IN_PREFIX]: 'STARTS IN',
  [LIVE_LABEL_KEY.COUNTDOWN_LIVE_NOW]: 'BROADCAST LIVE NOW',
  [LIVE_LABEL_KEY.COUNTDOWN_ENDED]: 'BROADCAST ENDED',
  [LIVE_LABEL_KEY.COUNTDOWN_WATCH_LIVE]: 'Watch Live',
  [LIVE_LABEL_KEY.COUNTDOWN_BACK_TO_GUIDE]: 'Back to Guide',
  [LIVE_LABEL_KEY.TV_STATUS_INITIAL]: 'Showing 24/7 public IPTV broadcasts — or import any .m3u playlist.',
  [LIVE_LABEL_KEY.TV_STATUS_IMPORTED_PREFIX]: 'Imported',
  [LIVE_LABEL_KEY.TV_STATUS_IMPORTED_MID]: 'HTTPS IPTV channels from',
  [LIVE_LABEL_KEY.TV_STATUS_NO_STREAMS_PREFIX]: 'No playable HTTPS streams found in',
  [LIVE_LABEL_KEY.TV_STATUS_LOADING_PREFIX]: 'Loading IPTV playlist:',
  [LIVE_LABEL_KEY.TV_STATUS_FAILED_PREFIX]: 'Failed to load IPTV playlist',
  [LIVE_LABEL_KEY.TV_TITLE]: 'Live IPTV & M3U Tuner',
  [LIVE_LABEL_KEY.TV_SUBTITLE]: '24/7 HLS broadcasts + M3U import',
  [LIVE_LABEL_KEY.TV_URL_PLACEHOLDER]: 'Paste public IPTV .m3u URL...',
  [LIVE_LABEL_KEY.TV_URL_ARIA]: 'IPTV M3U playlist URL',
  [LIVE_LABEL_KEY.TV_LOAD_M3U]: 'Load M3U',
  [LIVE_LABEL_KEY.TV_OPEN_M3U]: 'Open .m3u',
  [LIVE_LABEL_KEY.TV_LIVE_PILL]: 'LIVE',
  [LIVE_LABEL_KEY.TV_TUNING]: 'Tuning…',
  [LIVE_LABEL_KEY.TV_TUNE_LIVE]: 'Tune Live',
  [LIVE_LABEL_KEY.TV_RECORD]: 'Record',
  [LIVE_LABEL_KEY.TV_TIMERS_HEADING]: 'Scheduled DVR Timers',
  [LIVE_LABEL_KEY.TV_SCHEDULED]: 'Scheduled',
  [LIVE_LABEL_KEY.TV_CANCEL]: 'Cancel',
  [LIVE_LABEL_KEY.SYNCPLAY_TITLE]: 'SyncPlay Watch Party',
  [LIVE_LABEL_KEY.SYNCPLAY_UNSUPPORTED]: 'Not supported by the currently injected backend adapter.',
  [LIVE_LABEL_KEY.SYNCPLAY_ACTIVE_ROOM_PREFIX]: 'Active Room:',
  [LIVE_LABEL_KEY.SYNCPLAY_MEMBERS_PREFIX]: 'Members:',
  [LIVE_LABEL_KEY.SYNCPLAY_PLAY]: 'Sync Play',
  [LIVE_LABEL_KEY.SYNCPLAY_PAUSE]: 'Sync Pause',
  [LIVE_LABEL_KEY.SYNCPLAY_LEAVE]: 'Leave Room',
  [LIVE_LABEL_KEY.SYNCPLAY_CREATE]: 'Create Watch Party',
  [LIVE_LABEL_KEY.SYNCPLAY_JOIN_PREFIX]: 'Join',
});

/** Resolves a live/SyncPlay UI label key via optional translator `t`, falling back to `DEFAULT_LIVE_LABELS`. */
export const resolveLiveCopy = (key: LiveLabelKey, t?: LiveCopyTranslator): string =>
  t?.(key) ?? DEFAULT_LIVE_LABELS[key];
