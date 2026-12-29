import { formatTimecode } from '@openwebclient/primitives/timecode';
import { PLAYER_STYLES } from './sync/styles.ts';

export { formatTimecode };
export { queryPlayerElements, type PlayerElements } from './sync/playerElements.ts';

export const renderPlayerMarkup = (): string => {
  return `<style>${PLAYER_STYLES}</style>
<div class="stage" tabindex="-1" data-hud-hidden="false" data-fullscreen="false" data-url-open="false" data-qos-open="false" data-settings-open="false">
  <div class="viewport">
    <video id="video" playsinline></video>
    <div id="loading-overlay" class="loading-overlay" role="status" aria-live="polite" aria-hidden="true" data-state="idle" style="display:none"><span class="loading-spinner" aria-hidden="true"></span><span id="loading-label" class="loading-label"></span></div>
    <button id="pause-overlay" type="button" class="pause-overlay" hidden style="display:none" aria-hidden="true" aria-label="Play video"><span class="pause-play-circle" aria-hidden="true"></span><span id="pause-label" class="pause-label">Click to Play</span></button>
    <div id="error-overlay" class="error-overlay" role="alertdialog" aria-labelledby="error-title" aria-describedby="error-detail" hidden style="display:none" aria-hidden="true"><div class="error-card"><strong id="error-title" class="error-title">Stream Unavailable</strong><p id="error-detail" class="error-detail"></p><button id="btn-retry-stream" type="button" class="text-pill error-retry-btn" data-cmd="retry-stream" aria-label="Retry stream">Retry</button></div></div>
    <div id="rating-overlay" class="rating-bug" role="status"></div>
    <div id="subtitle-status" class="subtitle-status" role="status" aria-live="polite"></div>
    <div id="action-toast" class="action-toast" aria-live="polite"></div>
    <div id="skip-status" class="skip-status" role="status" aria-live="polite"></div>
    <div id="playback-status" class="skip-status" role="status" aria-live="polite"></div>
    <div id="caption" class="caption-overlay" aria-live="polite"></div>
    <div id="scrub-preview" class="scrub-preview"><img id="scrub-thumb" alt="Seek preview thumbnail" hidden style="display:none"/><span id="scrub-label"></span></div>
    <div id="ad-banner" class="banner" role="status"></div>
    <div id="upnext-banner" class="banner" role="region" aria-label="Up Next"><span id="upnext-text"></span><button type="button" class="text-pill" data-cmd="play-next">Play Next</button><button type="button" class="text-pill" data-cmd="dismiss-upnext" aria-label="Dismiss Up Next">Dismiss</button></div>
    <div id="next-episode-slot" class="next-episode-slot" hidden></div>
    <div id="err-banner" class="banner error" role="alert"></div>
    <button id="btn-unmute-overlay" type="button" class="unmute-pill" hidden style="display:none" aria-label="Unmute audio">Sound muted — Click to Unmute</button>
    <div class="skip-actions"><button id="btn-skip" type="button" class="text-pill" data-cmd="skip" style="display:none">Skip</button><button id="btn-undo-skip" type="button" class="text-pill" data-cmd="undo-skip" style="display:none">Undo</button></div>
    <div id="qos-bar" class="qos" aria-label="Playback diagnostics"></div>
    <div class="hud-top">
      <div class="hud-title-group">
        <strong id="title">Media Player</strong>
        <span id="status-pill" class="pill">IDLE</span>
      </div>
      <div class="hud-top-actions">
        <button id="btn-toggle-url" type="button" class="icon-btn" aria-label="Open stream URL" title="Open stream URL">Open URL</button>
        <button id="btn-toggle-qos" type="button" class="icon-btn" aria-label="Toggle playback stats (I)" title="Playback Stats (I)">Stats</button>
      </div>
    </div>
    <form id="network-url-form" class="url-bar">
      <input id="network-url-input" type="text" placeholder="Paste HLS (.m3u8), DASH (.mpd), MP4, or gateway URL..." aria-label="Network stream URL"/>
      <button id="btn-load-url" type="submit" class="text-pill">Open URL</button>
    </form>
    <div class="hud-bottom">
      <div class="scrubber-row">
        <input id="scrubber" type="range" min="0" max="100" step="any" value="0" aria-label="Seek timeline"/>
      </div>
      <div class="controls">
        <div class="controls-left">
          <button id="btn-play" type="button" class="icon-btn primary" data-cmd="toggle-play" data-playing="false" aria-label="Play (Space / K)" title="Play / Pause (Space / K)">Play</button>
          <button type="button" class="icon-btn" data-cmd="seek-back" aria-label="Rewind 10 seconds (Left / J)" title="Rewind 10s (← / J)">-10s</button>
          <button type="button" class="icon-btn" data-cmd="seek-forward" aria-label="Forward 10 seconds (Right / L)" title="Forward 10s (→ / L)">+10s</button>
          <button id="btn-jump-live" type="button" class="text-pill" data-cmd="jump-live" style="display:none">Jump to Live</button>
          <span class="vol-wrap">
            <button id="btn-mute" type="button" class="icon-btn" data-muted="false" aria-label="Mute (M)" title="Mute / Unmute (M)">Mute</button>
            <input id="vol-slider" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume"/>
          </span>
          <span class="time-readout"><span id="time-current">00:00</span><span class="time-sep">/</span><span id="time-duration">00:00</span></span>
        </div>
        <div class="controls-right">
          <button id="btn-settings" type="button" class="text-pill" aria-haspopup="true" aria-expanded="false" aria-controls="settings-menu" aria-label="Player settings" title="Playback Settings">Settings</button>
          <button id="btn-pip" type="button" class="icon-btn" aria-label="Picture in Picture" title="Picture-in-Picture">PiP</button>
          <button id="btn-theater" type="button" class="text-pill" data-theater="false" aria-pressed="false" aria-label="Enter Theater Mode (T)" title="Theater Mode (T)">Theater</button>
          <button id="btn-fs" type="button" class="icon-btn" data-fullscreen="false" aria-label="Enter Fullscreen (F)" title="Fullscreen (F)">Fullscreen</button>
        </div>
      </div>
    </div>
    <div id="settings-menu" class="settings-menu" role="menu" aria-label="Playback settings" hidden>
      <label class="settings-row"><span>Speed</span><select id="sel-rate" aria-label="Playback speed" title="Playback speed"><option value="0.5">0.5x</option><option value="0.75">0.75x</option><option value="1" selected>1x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option><option value="2">2x</option></select></label>
      <label class="settings-row"><span>Quality</span><select id="sel-quality" aria-label="Video quality" title="Video quality" disabled aria-disabled="true"><option value="auto" selected>Auto</option></select></label>
      <label class="settings-row"><span>Audio</span><select id="sel-audio" aria-label="Audio track" title="Audio Track"></select></label>
      <label class="settings-row"><span>Subtitles</span><select id="sel-sub" aria-label="Subtitle track (C)" title="Subtitles / Captions (C)" data-cc-active="false"></select></label>
      <div class="settings-actions">
        <button id="btn-autoplay" type="button" class="text-pill" data-cmd="toggle-autoplay" aria-pressed="false" aria-label="Toggle autoplay next video" title="Autoplay Next: Off">Autoplay: Off</button>
        <button id="btn-skip-mode" type="button" class="text-pill" data-cmd="toggle-skip-mode" aria-pressed="false">Skip: Manual</button>
        <button id="btn-frame-back" type="button" class="text-pill frame-pill" data-cmd="frame-back" aria-label="Previous frame (,)" title="Previous Frame (,)">-1f</button>
        <button id="btn-frame-fwd" type="button" class="text-pill frame-pill" data-cmd="frame-forward" aria-label="Next frame (.)" title="Next Frame (.)">+1f</button>
        <button type="button" class="icon-btn" data-cmd="download" aria-label="Download offline" title="Download">Download</button>
        <button id="btn-shortcuts" type="button" class="text-pill" aria-label="Keyboard Shortcuts (?)" title="Keyboard Shortcuts (?)">?</button>
      </div>
    </div>
    <div id="shortcut-overlay" class="shortcut-overlay" hidden></div>
  </div>
</div>`;
};
