import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SOURCE_LAUNCHER_FORMAT, type SourceLauncherFormat } from '../playerChromeEnums.ts';
import {
  DEFAULT_LAUNCHER_COPY,
  LAUNCHER_COPY_KEY,
  resolveLauncherCopy,
  type LauncherCopyKey,
  type LauncherCopyTranslator,
} from './launcherCopy.ts';
import { SOURCE_LAUNCHER_STYLES } from './sourceLauncherStyles.ts';

/** Queued local video or audio file held as a revocable `blob:` URL inside `SbcSourceLauncher`. */
export interface LocalMediaEntry {
  id: string;
  name: string;
  sizeBytes: number;
  objectUrl: string;
  mimeType: string;
  subtitleName?: string;
  subtitleText?: string;
}

/** Built-in CORS-open direct stream preset for instant native player verification. */
export interface SourceLauncherPreset {
  id: string;
  labelKey: LauncherCopyKey;
  label: string;
  format: SourceLauncherFormat;
  streamUrl: string;
}

/** Verified public-domain / CC-BY streams that play natively in `<video>` + Shaka with full controls. */
export const SAMPLE_SOURCE_PRESETS: ReadonlyArray<SourceLauncherPreset> = Object.freeze([
  { id: 'hls-bbb', labelKey: LAUNCHER_COPY_KEY.PRESET_HLS_BBB, label: DEFAULT_LAUNCHER_COPY[LAUNCHER_COPY_KEY.PRESET_HLS_BBB], format: SOURCE_LAUNCHER_FORMAT.HLS, streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' },
  { id: 'dash-sintel', labelKey: LAUNCHER_COPY_KEY.PRESET_DASH_SINTEL, label: DEFAULT_LAUNCHER_COPY[LAUNCHER_COPY_KEY.PRESET_DASH_SINTEL], format: SOURCE_LAUNCHER_FORMAT.DASH, streamUrl: 'https://storage.googleapis.com/shaka-demo-assets/sintel/dash.mpd' },
  { id: 'mp4-superman', labelKey: LAUNCHER_COPY_KEY.PRESET_MP4_SUPERMAN, label: DEFAULT_LAUNCHER_COPY[LAUNCHER_COPY_KEY.PRESET_MP4_SUPERMAN], format: SOURCE_LAUNCHER_FORMAT.DIRECT, streamUrl: 'https://archive.org/download/superman_1941/superman_1941_512kb.mp4' },
  { id: 'mp4-joelouis', labelKey: LAUNCHER_COPY_KEY.PRESET_MP4_JOELOUIS, label: DEFAULT_LAUNCHER_COPY[LAUNCHER_COPY_KEY.PRESET_MP4_JOELOUIS], format: SOURCE_LAUNCHER_FORMAT.DIRECT, streamUrl: 'https://archive.org/download/TheJoeLouisStory/The_Joe_Louis_Story_512kb.mp4' },
]);

export const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const renderLocalPlaylistHtml = (queue: ReadonlyArray<LocalMediaEntry>, activeIndex: number): string => {
  return queue
    .map(
      (entry, idx) => `
        <div class="track${idx === activeIndex ? ' active' : ''}">
          <button type="button" class="track-btn" data-track-idx="${idx}">${idx === activeIndex ? '▶ ' : ''}${escapeHtml(entry.name)}</button>
          <span class="track-meta">${escapeHtml(formatFileSize(entry.sizeBytes))}</span>
        </div>
      `,
    )
    .join('');
};

/** Renders `<sbc-source-launcher>` shadow DOM HTML markup using typed i18n-ready copy. */
export const renderSourceLauncherMarkup = (gatewayUrl: string, t?: LauncherCopyTranslator): string => {
  const lbl = (key: LauncherCopyKey): string => escapeHtml(resolveLauncherCopy(key, t));
  const presetHtml = SAMPLE_SOURCE_PRESETS.map(
    (p) =>
      `<button type="button" class="preset-btn" data-preset-id="${escapeHtml(p.id)}">${lbl(p.labelKey)}</button>`,
  ).join('');

  return `<style>${SOURCE_LAUNCHER_STYLES}</style><div class="launcher-grid"><section class="card" aria-label="${lbl(LAUNCHER_COPY_KEY.LOCAL_CARD_ARIA)}"><h2>${lbl(LAUNCHER_COPY_KEY.LOCAL_HEADING)}</h2><p>${lbl(LAUNCHER_COPY_KEY.LOCAL_DESC_PREFIX)}<code>.vtt</code>${lbl(LAUNCHER_COPY_KEY.LOCAL_DESC_MIDDLE)}<code>.srt</code>${lbl(LAUNCHER_COPY_KEY.LOCAL_DESC_SUFFIX)}</p><div id="dropzone" class="dropzone" role="button" tabindex="0" aria-label="${lbl(LAUNCHER_COPY_KEY.DROPZONE_ARIA)}"><span class="drop-title">${lbl(LAUNCHER_COPY_KEY.DROPZONE_TITLE)}</span><span class="drop-sub">${lbl(LAUNCHER_COPY_KEY.DROPZONE_SUBTITLE)}</span></div><input id="file-input" class="file-input" type="file" multiple accept="video/*,audio/*,.mkv,.mp4,.webm,.mov,.vtt,.srt,.ass,.ssa"/><div class="row"><button id="btn-pick-files" type="button" class="primary">${lbl(LAUNCHER_COPY_KEY.OPEN_FILES)}</button><button id="btn-prev-track" type="button">${lbl(LAUNCHER_COPY_KEY.PREV_TRACK)}</button><button id="btn-next-track" type="button">${lbl(LAUNCHER_COPY_KEY.NEXT_TRACK)}</button><button id="btn-clear-queue" type="button">${lbl(LAUNCHER_COPY_KEY.CLEAR_QUEUE)}</button></div><div id="playlist" class="playlist" aria-label="${lbl(LAUNCHER_COPY_KEY.PLAYLIST_ARIA)}"></div></section><section class="card" aria-label="${lbl(LAUNCHER_COPY_KEY.NETWORK_CARD_ARIA)}"><h2>${lbl(LAUNCHER_COPY_KEY.NETWORK_HEADING)}</h2><p>${lbl(LAUNCHER_COPY_KEY.NETWORK_DESC_PREFIX)}<code>&lt;video&gt;</code>${lbl(LAUNCHER_COPY_KEY.NETWORK_DESC_SUFFIX)}</p><form id="source-url-form" class="field"><label for="source-url-input">${lbl(LAUNCHER_COPY_KEY.STREAM_URL_LABEL)}</label><input id="source-url-input" type="text" placeholder="${lbl(LAUNCHER_COPY_KEY.STREAM_URL_PLACEHOLDER)}"/><div class="row"><select id="source-format" aria-label="${lbl(LAUNCHER_COPY_KEY.FORMAT_ARIA)}" style="flex:1;min-width:130px"><option value="auto" selected>${lbl(LAUNCHER_COPY_KEY.FORMAT_AUTO)}</option><option value="hls">${lbl(LAUNCHER_COPY_KEY.FORMAT_HLS)}</option><option value="dash">${lbl(LAUNCHER_COPY_KEY.FORMAT_DASH)}</option><option value="direct">${lbl(LAUNCHER_COPY_KEY.FORMAT_DIRECT)}</option></select><button id="btn-play-url" type="submit" class="primary">${lbl(LAUNCHER_COPY_KEY.PLAY_URL)}</button></div><label for="source-sub-input">${lbl(LAUNCHER_COPY_KEY.SUBTITLE_URL_LABEL)}</label><input id="source-sub-input" type="text" placeholder="${lbl(LAUNCHER_COPY_KEY.SUBTITLE_URL_PLACEHOLDER)}"/><label for="gateway-url-input">${lbl(LAUNCHER_COPY_KEY.GATEWAY_URL_LABEL)}</label><input id="gateway-url-input" type="text" value="${escapeHtml(gatewayUrl)}" placeholder="${lbl(LAUNCHER_COPY_KEY.GATEWAY_URL_PLACEHOLDER)}"/></form><div class="row" aria-label="${lbl(LAUNCHER_COPY_KEY.PRESETS_ARIA)}">${presetHtml}</div></section></div><div id="source-status" class="status-line">${lbl(LAUNCHER_COPY_KEY.STATUS_READY)}</div><sbc-video-player id="source-player"></sbc-video-player>`;
};
