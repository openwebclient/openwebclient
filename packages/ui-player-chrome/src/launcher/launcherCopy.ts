import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Closed-world i18n-ready UI copy keys for `<sbc-source-launcher>`. */
export const LAUNCHER_COPY_KEY = /*#__PURE__*/ Object.freeze({
  LOCAL_CARD_ARIA: 'launcher.localCardAria',
  LOCAL_HEADING: 'launcher.localHeading',
  LOCAL_DESC_PREFIX: 'launcher.localDescPrefix',
  LOCAL_DESC_MIDDLE: 'launcher.localDescMiddle',
  LOCAL_DESC_SUFFIX: 'launcher.localDescSuffix',
  DROPZONE_ARIA: 'launcher.dropzoneAria',
  DROPZONE_TITLE: 'launcher.dropzoneTitle',
  DROPZONE_SUBTITLE: 'launcher.dropzoneSubtitle',
  OPEN_FILES: 'launcher.openFiles',
  PREV_TRACK: 'launcher.prevTrack',
  NEXT_TRACK: 'launcher.nextTrack',
  CLEAR_QUEUE: 'launcher.clearQueue',
  PLAYLIST_ARIA: 'launcher.playlistAria',
  NETWORK_CARD_ARIA: 'launcher.networkCardAria',
  NETWORK_HEADING: 'launcher.networkHeading',
  NETWORK_DESC_PREFIX: 'launcher.networkDescPrefix',
  NETWORK_DESC_SUFFIX: 'launcher.networkDescSuffix',
  STREAM_URL_LABEL: 'launcher.streamUrlLabel',
  STREAM_URL_PLACEHOLDER: 'launcher.streamUrlPlaceholder',
  FORMAT_ARIA: 'launcher.formatAria',
  FORMAT_AUTO: 'launcher.formatAuto',
  FORMAT_HLS: 'launcher.formatHls',
  FORMAT_DASH: 'launcher.formatDash',
  FORMAT_DIRECT: 'launcher.formatDirect',
  PLAY_URL: 'launcher.playUrl',
  SUBTITLE_URL_LABEL: 'launcher.subtitleUrlLabel',
  SUBTITLE_URL_PLACEHOLDER: 'launcher.subtitleUrlPlaceholder',
  GATEWAY_URL_LABEL: 'launcher.gatewayUrlLabel',
  GATEWAY_URL_PLACEHOLDER: 'launcher.gatewayUrlPlaceholder',
  PRESETS_ARIA: 'launcher.presetsAria',
  STATUS_READY: 'launcher.statusReady',
  PRESET_HLS_BBB: 'launcher.presetHlsBbb',
  PRESET_DASH_SINTEL: 'launcher.presetDashSintel',
  PRESET_MP4_SUPERMAN: 'launcher.presetMp4Superman',
  PRESET_MP4_JOELOUIS: 'launcher.presetMp4Joelouis',
} as const);

/** Union of all canonical `<sbc-source-launcher>` UI copy keys. */
export type LauncherCopyKey = (typeof LAUNCHER_COPY_KEY)[keyof typeof LAUNCHER_COPY_KEY];

/** Ordered canonical `<sbc-source-launcher>` UI copy keys. */
export const LAUNCHER_COPY_KEYS: readonly LauncherCopyKey[] = freezeEnumValues(LAUNCHER_COPY_KEY);

/** Runtime type guard for `LauncherCopyKey`. */
export const isLauncherCopyKey = createEnumGuard(LAUNCHER_COPY_KEYS);

/** Optional i18n translator callback for `<sbc-source-launcher>` copy keys. */
export type LauncherCopyTranslator = (key: LauncherCopyKey) => string | undefined;

/** Default English UI copy catalog for `<sbc-source-launcher>`. */
export const DEFAULT_LAUNCHER_COPY: Readonly<Record<LauncherCopyKey, string>> = Object.freeze({
  [LAUNCHER_COPY_KEY.LOCAL_CARD_ARIA]: 'Local Machine Media',
  [LAUNCHER_COPY_KEY.LOCAL_HEADING]: 'Play Local Files',
  [LAUNCHER_COPY_KEY.LOCAL_DESC_PREFIX]: 'Drop local video, audio, and ',
  [LAUNCHER_COPY_KEY.LOCAL_DESC_MIDDLE]: '/',
  [LAUNCHER_COPY_KEY.LOCAL_DESC_SUFFIX]: ' files. Playback stays local in your browser.',
  [LAUNCHER_COPY_KEY.DROPZONE_ARIA]: 'Choose or drop local media files',
  [LAUNCHER_COPY_KEY.DROPZONE_TITLE]: 'Drop media or subtitle files',
  [LAUNCHER_COPY_KEY.DROPZONE_SUBTITLE]: 'or click to browse (.mp4, .webm, .mkv, .vtt, .srt)',
  [LAUNCHER_COPY_KEY.OPEN_FILES]: 'Open Files...',
  [LAUNCHER_COPY_KEY.PREV_TRACK]: 'Prev',
  [LAUNCHER_COPY_KEY.NEXT_TRACK]: 'Next',
  [LAUNCHER_COPY_KEY.CLEAR_QUEUE]: 'Clear',
  [LAUNCHER_COPY_KEY.PLAYLIST_ARIA]: 'Local media playlist',
  [LAUNCHER_COPY_KEY.NETWORK_CARD_ARIA]: 'Network Stream Source',
  [LAUNCHER_COPY_KEY.NETWORK_HEADING]: 'Open Network Stream',
  [LAUNCHER_COPY_KEY.NETWORK_DESC_PREFIX]: 'Plays natively in ',
  [LAUNCHER_COPY_KEY.NETWORK_DESC_SUFFIX]: ' + Shaka with subtitles and QoS HUD.',
  [LAUNCHER_COPY_KEY.STREAM_URL_LABEL]: 'Stream URL',
  [LAUNCHER_COPY_KEY.STREAM_URL_PLACEHOLDER]: 'https://.../master.m3u8, .mpd, or .mp4',
  [LAUNCHER_COPY_KEY.FORMAT_ARIA]: 'Stream format',
  [LAUNCHER_COPY_KEY.FORMAT_AUTO]: 'Format: Auto',
  [LAUNCHER_COPY_KEY.FORMAT_HLS]: 'HLS',
  [LAUNCHER_COPY_KEY.FORMAT_DASH]: 'DASH',
  [LAUNCHER_COPY_KEY.FORMAT_DIRECT]: 'Direct',
  [LAUNCHER_COPY_KEY.PLAY_URL]: 'Play',
  [LAUNCHER_COPY_KEY.SUBTITLE_URL_LABEL]: 'Subtitle URL (.vtt/.srt)',
  [LAUNCHER_COPY_KEY.SUBTITLE_URL_PLACEHOLDER]: 'https://.../captions.vtt',
  [LAUNCHER_COPY_KEY.GATEWAY_URL_LABEL]: 'Gateway URL (RTSP/RTMP/SRT)',
  [LAUNCHER_COPY_KEY.GATEWAY_URL_PLACEHOLDER]: 'http://localhost:8097/stream?url={url}',
  [LAUNCHER_COPY_KEY.PRESETS_ARIA]: 'Verified direct stream presets',
  [LAUNCHER_COPY_KEY.STATUS_READY]: 'Ready — drop a local file or paste a stream URL.',
  [LAUNCHER_COPY_KEY.PRESET_HLS_BBB]: 'HLS · Big Buck Bunny (.m3u8)',
  [LAUNCHER_COPY_KEY.PRESET_DASH_SINTEL]: 'DASH · Sintel (.mpd)',
  [LAUNCHER_COPY_KEY.PRESET_MP4_SUPERMAN]: 'MP4 · 1941 Superman',
  [LAUNCHER_COPY_KEY.PRESET_MP4_JOELOUIS]: 'MP4 · The Joe Louis Story',
});

/** Resolves a `<sbc-source-launcher>` UI copy string through an optional translator with English fallback. */
export const resolveLauncherCopy = (key: LauncherCopyKey, t?: LauncherCopyTranslator): string =>
  t?.(key) ?? DEFAULT_LAUNCHER_COPY[key];
