import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SOURCE_LAUNCHER_FORMAT, type SourceLauncherFormat } from '../playerChromeEnums.ts';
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
  label: string;
  format: SourceLauncherFormat;
  streamUrl: string;
}

/** Verified public-domain / CC-BY streams that play natively in `<video>` + Shaka with full controls. */
export const SAMPLE_SOURCE_PRESETS: ReadonlyArray<SourceLauncherPreset> = Object.freeze([
  { id: 'hls-bbb', label: 'HLS · Big Buck Bunny (.m3u8)', format: SOURCE_LAUNCHER_FORMAT.HLS, streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' },
  { id: 'dash-sintel', label: 'DASH · Sintel (.mpd)', format: SOURCE_LAUNCHER_FORMAT.DASH, streamUrl: 'https://storage.googleapis.com/shaka-demo-assets/sintel/dash.mpd' },
  { id: 'mp4-superman', label: 'MP4 · 1941 Superman', format: SOURCE_LAUNCHER_FORMAT.DIRECT, streamUrl: 'https://archive.org/download/superman_1941/superman_1941_512kb.mp4' },
  { id: 'mp4-joelouis', label: 'MP4 · The Joe Louis Story', format: SOURCE_LAUNCHER_FORMAT.DIRECT, streamUrl: 'https://archive.org/download/TheJoeLouisStory/The_Joe_Louis_Story_512kb.mp4' },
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

export const renderSourceLauncherMarkup = (gatewayUrl: string): string => {
  const presetHtml = SAMPLE_SOURCE_PRESETS.map(
    (p) =>
      `<button type="button" class="preset-btn" data-preset-id="${escapeHtml(p.id)}">${escapeHtml(p.label)}</button>`,
  ).join('');

  return `<style>${SOURCE_LAUNCHER_STYLES}</style><div class="launcher-grid"><section class="card" aria-label="Local Machine Media"><h2>Play Local Files</h2><p>Drop local video, audio, and <code>.vtt</code>/<code>.srt</code> files. Playback stays local in your browser.</p><div id="dropzone" class="dropzone" role="button" tabindex="0" aria-label="Choose or drop local media files"><span class="drop-title">Drop media or subtitle files</span><span class="drop-sub">or click to browse (.mp4, .webm, .mkv, .vtt, .srt)</span></div><input id="file-input" class="file-input" type="file" multiple accept="video/*,audio/*,.mkv,.mp4,.webm,.mov,.vtt,.srt,.ass,.ssa"/><div class="row"><button id="btn-pick-files" type="button" class="primary">Open Files...</button><button id="btn-prev-track" type="button">Prev</button><button id="btn-next-track" type="button">Next</button><button id="btn-clear-queue" type="button">Clear</button></div><div id="playlist" class="playlist" aria-label="Local media playlist"></div></section><section class="card" aria-label="Network Stream Source"><h2>Open Network Stream</h2><p>Plays natively in <code>&lt;video&gt;</code> + Shaka with subtitles and QoS HUD.</p><form id="source-url-form" class="field"><label for="source-url-input">Stream URL</label><input id="source-url-input" type="text" placeholder="https://.../master.m3u8, .mpd, or .mp4"/><div class="row"><select id="source-format" aria-label="Stream format" style="flex:1;min-width:130px"><option value="auto" selected>Format: Auto</option><option value="hls">HLS</option><option value="dash">DASH</option><option value="direct">Direct</option></select><button id="btn-play-url" type="submit" class="primary">Play</button></div><label for="source-sub-input">Subtitle URL (.vtt/.srt)</label><input id="source-sub-input" type="text" placeholder="https://.../captions.vtt"/><label for="gateway-url-input">Gateway URL (RTSP/RTMP/SRT)</label><input id="gateway-url-input" type="text" value="${escapeHtml(gatewayUrl)}" placeholder="http://localhost:8097/stream?url={url}"/></form><div class="row" aria-label="Verified direct stream presets">${presetHtml}</div></section></div><div id="source-status" class="status-line">Ready — drop a local file or paste a stream URL.</div><sbc-video-player id="source-player"></sbc-video-player>`;
};
