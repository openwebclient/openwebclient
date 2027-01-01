import { PLAYBACK_STATUS, PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { asInteractiveElement, emitComponentEvent, isElementDisabled, type DomControlLike } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import { CAPTION_TRACK_MODE } from '../playerEnums.ts';
import { updatePlayerPreferences } from '../sync/playerPreferences.ts';
import { PLAYER_DATA_ATTR, PLAYER_DOM_EVENT, PLAYER_KEY } from '../playerProtocol.ts';
import type { PlayerElements } from '../template.ts';
import { resolveSeekBounds, seekPlayerTo } from './playerSeek.ts';

const isVisibleControl = (el: DomControlLike): boolean => {
  if (isElementDisabled(el) || el.style?.display === 'none') return false;
  if (typeof getComputedStyle === 'function' && typeof Element !== 'undefined' && el instanceof Element) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
  }
  return true;
};

export const getPlayerControlRow = (els: PlayerElements): Array<HTMLElement & DomControlLike> => {
  const ordered: unknown[] = [
    els.btnPlay,
    els.stage.querySelector('button[data-cmd="seek-back"]'),
    els.stage.querySelector('button[data-cmd="seek-forward"]'),
    els.btnFrameBack, els.btnFrameFwd, els.btnJumpLive, els.btnMute, els.volSlider,
    els.btnAutoplay, els.btnSkipMode, els.btnSkip, els.btnUndoSkip, els.selRate, els.selQuality, els.selAudio, els.selSub,
    els.stage.querySelector('button[data-cmd="download"]'),
    els.btnPip, els.btnTheater, els.btnShortcuts, els.btnFs,
  ];
  return ordered
    .map((n) => asInteractiveElement(n))
    .filter((el): el is HTMLElement & DomControlLike => Boolean(el && isVisibleControl(el)));
};

export const seekPlayerBy = (
  host: VideoPlayerHostLike,
  els: PlayerElements,
  showToast: (label: string) => void,
  deltaSec: number,
): void => {
  if (host._state.status === PLAYBACK_STATUS.AD_BREAK) return;
  const base = Number.isFinite(els.video.currentTime) && els.video.currentTime > 0
    ? els.video.currentTime
    : host._state.positionSec || 0;
  seekPlayerTo(host, base + deltaSec, { command: PLAYER_COMMAND.SEEK, markSeeking: true });
  showToast(deltaSec > 0 ? `+${Math.round(deltaSec)}s` : `${Math.round(deltaSec)}s`);
};

export const adjustPlayerVolume = (els: PlayerElements, showToast: (label: string) => void, delta: number): void => {
  const cur = els.video.muted ? 0 : (Number.isFinite(els.video.volume) ? els.video.volume : 1);
  const next = Math.max(0, Math.min(1, Number((cur + delta).toFixed(2))));

  els.video.volume = next;
  els.video.muted = next === 0;
  els.volSlider.value = String(next);
  els.btnMute.textContent = els.video.muted ? 'Unmute' : 'Mute';
  els.btnMute.setAttribute?.(PLAYER_DATA_ATTR.MUTED, els.video.muted ? 'true' : 'false');
  showToast(els.video.muted ? 'Muted' : `Volume ${Math.round(next * 100)}%`);
};

export const handlePlayerShortcutKey = (
  host: VideoPlayerHostLike,
  els: PlayerElements,
  showToast: (label: string) => void,
  key: string,
  tag: string,
  target: DomControlLike | null,
): boolean => {
  const lower = key.toLowerCase();
  if ((key === PLAYER_KEY.SPACE && (tag !== 'BUTTON' || Object.is(target, els.btnPlay))) || lower === 'k' || key === 'MediaPlayPause') {
    els.btnPlay.click();
    showToast(els.video.paused ? 'Paused' : 'Playing');
    return true;
  }

  if (lower === 'm') { els.btnMute.click(); showToast(els.video.muted ? 'Muted' : 'Unmuted'); return true; }
  if (lower === 'f') { els.btnFs.click(); return true; }
  if (lower === 't' && host.toggleTheater) { showToast(host.toggleTheater() ? 'Theater Mode' : 'Exit Theater'); return true; }
  if (lower === 'p') { els.btnPip.click(); return true; }
  if (key === '?' && host.toggleShortcutHelp) { host.toggleShortcutHelp(); return true; }
  if (lower === 'i') { els.btnToggleQos?.click(); return true; }

  if (key === '<' || key === '[' || key === '>' || key === ']') {
    const step = key === '>' || key === ']' ? 0.25 : -0.25;
    const nextRate = host.setPlaybackSpeed?.((host._state.playbackRate || 1) + step);
    if (typeof nextRate === 'number') showToast(`Speed ${nextRate}x`);
    return true;
  }

  if (lower === 's' && els.btnSkip && els.btnSkip.style?.display !== 'none') {
    els.btnSkip.click();
    showToast('Skipped');
    return true;
  }
  if (lower === 'u' && els.btnUndoSkip && els.btnUndoSkip.style?.display !== 'none') {
    els.btnUndoSkip.click();
    showToast('Undid skip');
    return true;
  }

  if (lower === 'j' || lower === 'l') { seekPlayerBy(host, els, showToast, lower === 'j' ? -10 : 10); return true; }

  if (key === ',' || key === '.') {
    const btn = key === ',' ? els.btnFrameBack : els.btnFrameFwd;
    if (btn && !btn.disabled) { btn.click(); showToast(key === ',' ? 'Frame -1' : 'Frame +1'); }
    return true;
  }

  if (lower === 'c') {
    const tracks = host._state.subtitleTracks.filter((t) => t && t !== CAPTION_TRACK_MODE.OFF);
    const next = host._state.subtitleTrack === CAPTION_TRACK_MODE.OFF ? (tracks[0] ?? 'en-US') : CAPTION_TRACK_MODE.OFF;
    els.selSub.value = next;
    host._driver?.selectTextTrack(next);
    host._state = { ...host._state, subtitleTrack: next };
    updatePlayerPreferences({ subtitleLanguage: next });

    host.updateCaption();
    emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, { command: PLAYER_COMMAND.SET_SUBTITLE, subtitleTrack: next });
    showToast(next === CAPTION_TRACK_MODE.OFF ? 'Captions Off' : `CC: ${next}`);
    return true;
  }

  if (key === PLAYER_KEY.ESCAPE && els.stage.getAttribute?.(PLAYER_DATA_ATTR.URL_OPEN) === 'true') {
    els.stage.setAttribute?.(PLAYER_DATA_ATTR.URL_OPEN, 'false');
    return true;
  }

  if (/^[0-9]$/.test(key)) {
    const bounds = resolveSeekBounds(host);
    if (bounds && bounds.end > bounds.start) {
      const targetSec = bounds.start + (bounds.end - bounds.start) * (Number(key) / 10);
      seekPlayerTo(host, targetSec, { command: PLAYER_COMMAND.SEEK, markSeeking: true });
      return true;
    }
  }
  return false;
};
