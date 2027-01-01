import {
  PLAYER_LABEL_KEY,
  PLAYER_LABEL_KEYS,
  isPlayerLabelKey,
  type PlayerLabelKey,
} from './playerLabelKeys.ts';

export { PLAYER_LABEL_KEY, PLAYER_LABEL_KEYS, isPlayerLabelKey, type PlayerLabelKey };

/** Fallback audio track label used when a stream exposes no named audio languages. */
export const DEFAULT_AUDIO_TRACK_LABEL = 'Default';

/** Optional i18n translator callback for `<sbc-video-player>` copy keys. */
export type PlayerLabelTranslator = (key: PlayerLabelKey) => string | undefined;

/** Default English UI copy catalog for `<sbc-video-player>`. */
export const DEFAULT_PLAYER_LABELS: Readonly<Record<PlayerLabelKey, string>> = Object.freeze({
  [PLAYER_LABEL_KEY.PLAY_VIDEO_ARIA]: 'Play video',
  [PLAYER_LABEL_KEY.CLICK_TO_PLAY]: 'Click to Play',
  [PLAYER_LABEL_KEY.STREAM_UNAVAILABLE]: 'Stream Unavailable',
  [PLAYER_LABEL_KEY.RETRY]: 'Retry',
  [PLAYER_LABEL_KEY.SEEK_PREVIEW_ALT]: 'Seek preview',
  [PLAYER_LABEL_KEY.UP_NEXT_ARIA]: 'Up Next',
  [PLAYER_LABEL_KEY.PLAY_NEXT]: 'Play Next',
  [PLAYER_LABEL_KEY.DISMISS_UP_NEXT_ARIA]: 'Dismiss Up Next',
  [PLAYER_LABEL_KEY.DISMISS]: 'Dismiss',
  [PLAYER_LABEL_KEY.UNMUTE_OVERLAY]: 'Sound muted — Click to Unmute',
  [PLAYER_LABEL_KEY.SKIP]: 'Skip',
  [PLAYER_LABEL_KEY.UNDO]: 'Undo',
  [PLAYER_LABEL_KEY.QOS_ARIA]: 'Playback diagnostics',
  [PLAYER_LABEL_KEY.DEFAULT_TITLE]: 'Media Player',
  [PLAYER_LABEL_KEY.DEFAULT_STATUS]: 'IDLE',
  [PLAYER_LABEL_KEY.OPEN_URL_ARIA]: 'Open stream URL',
  [PLAYER_LABEL_KEY.OPEN_URL]: 'Open URL',
  [PLAYER_LABEL_KEY.TOGGLE_QOS_ARIA]: 'Toggle playback stats (I)',
  [PLAYER_LABEL_KEY.TOGGLE_QOS_TITLE]: 'Playback Stats (I)',
  [PLAYER_LABEL_KEY.STATS]: 'Stats',
  [PLAYER_LABEL_KEY.STREAM_URL_PLACEHOLDER]: 'Stream URL...',
  [PLAYER_LABEL_KEY.STREAM_URL_ARIA]: 'Network stream URL',
  [PLAYER_LABEL_KEY.SEEK_TIMELINE_ARIA]: 'Seek timeline',
  [PLAYER_LABEL_KEY.PLAY_ARIA]: 'Play (Space / K)',
  [PLAYER_LABEL_KEY.PLAY]: 'Play',
  [PLAYER_LABEL_KEY.SEEK_BACK_ARIA]: 'Rewind 10s (Left / J)',
  [PLAYER_LABEL_KEY.SEEK_BACK]: '-10s',
  [PLAYER_LABEL_KEY.SEEK_FORWARD_ARIA]: 'Forward 10s (Right / L)',
  [PLAYER_LABEL_KEY.SEEK_FORWARD]: '+10s',
  [PLAYER_LABEL_KEY.JUMP_TO_LIVE]: 'Jump to Live',
  [PLAYER_LABEL_KEY.MUTE_ARIA]: 'Mute (M)',
  [PLAYER_LABEL_KEY.MUTE]: 'Mute',
  [PLAYER_LABEL_KEY.VOLUME_ARIA]: 'Volume',
  [PLAYER_LABEL_KEY.SETTINGS_ARIA]: 'Player settings',
  [PLAYER_LABEL_KEY.SETTINGS]: 'Settings',
  [PLAYER_LABEL_KEY.PIP_ARIA]: 'Picture in Picture',
  [PLAYER_LABEL_KEY.PIP]: 'PiP',
  [PLAYER_LABEL_KEY.THEATER_ARIA]: 'Theater Mode (T)',
  [PLAYER_LABEL_KEY.THEATER]: 'Theater',
  [PLAYER_LABEL_KEY.FULLSCREEN_ARIA]: 'Fullscreen (F)',
  [PLAYER_LABEL_KEY.FULLSCREEN]: 'Fullscreen',
  [PLAYER_LABEL_KEY.SETTINGS_MENU_ARIA]: 'Playback settings',
  [PLAYER_LABEL_KEY.SPEED_LABEL]: 'Speed',
  [PLAYER_LABEL_KEY.SPEED_ARIA]: 'Playback speed',
  [PLAYER_LABEL_KEY.QUALITY_LABEL]: 'Quality',
  [PLAYER_LABEL_KEY.QUALITY_ARIA]: 'Video quality',
  [PLAYER_LABEL_KEY.QUALITY_AUTO]: 'Auto',
  [PLAYER_LABEL_KEY.AUDIO_LABEL]: 'Audio',
  [PLAYER_LABEL_KEY.AUDIO_ARIA]: 'Audio track',
  [PLAYER_LABEL_KEY.SUBTITLES_LABEL]: 'Subtitles',
  [PLAYER_LABEL_KEY.SUBTITLES_ARIA]: 'Subtitle track (C)',
  [PLAYER_LABEL_KEY.AUTOPLAY_ARIA]: 'Toggle autoplay',
  [PLAYER_LABEL_KEY.AUTOPLAY_OFF]: 'Autoplay: Off',
  [PLAYER_LABEL_KEY.SKIP_MANUAL]: 'Skip: Manual',
  [PLAYER_LABEL_KEY.FRAME_BACK_ARIA]: 'Previous frame (,)',
  [PLAYER_LABEL_KEY.FRAME_BACK]: '-1f',
  [PLAYER_LABEL_KEY.FRAME_FWD_ARIA]: 'Next frame (.)',
  [PLAYER_LABEL_KEY.FRAME_FWD]: '+1f',
  [PLAYER_LABEL_KEY.DOWNLOAD_ARIA]: 'Download',
  [PLAYER_LABEL_KEY.DOWNLOAD]: 'Download',
  [PLAYER_LABEL_KEY.SHORTCUTS_ARIA]: 'Shortcuts (?)',
  [PLAYER_LABEL_KEY.SHORTCUTS]: '?',
});

/** Resolves a `<sbc-video-player>` UI label through an optional translator with English fallback. */
export const resolvePlayerLabel = (key: PlayerLabelKey, t?: PlayerLabelTranslator): string =>
  t?.(key) ?? DEFAULT_PLAYER_LABELS[key];
