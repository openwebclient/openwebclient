import { PLAY_METHOD, PLAYBACK_STATUS, PLAYER_COMMAND } from '@openwebclient/data-types/player';
import type { QosMetrics } from '@openwebclient/media-core/types';
import { readRecordNumber } from '@openwebclient/ui-kit/dom-utils';
import { LOADING_STATE, type LoadingState, type PlayerDriverLike, type PlayerViewState, type SkipUiState } from '../constants.ts';
import { PLAYER_DATA_ATTR } from '../playerProtocol.ts';
import { syncSkipControls } from './skipStatusSync.ts';
import { formatTimecode, type PlayerElements } from '../template.ts';
import { syncErrorOverlay, syncLoadingOverlay, syncPauseOverlay } from './playerLoading.ts';

const setBtn = (btn: HTMLButtonElement | null, ok: boolean, busy: boolean, label: string, title: string, aria = title): void => {
  if (!btn) return;

  btn.disabled = !ok;
  btn.setAttribute?.('aria-disabled', String(!ok || busy));
  btn.setAttribute?.('aria-busy', String(busy));

  btn.textContent = label;
  btn.title = title;
  btn.setAttribute?.('aria-label', aria);
};

const syncCmd = (els: PlayerElements, state: PlayerViewState, busyCommand?: string | null): void => {
  const dB = busyCommand === PLAYER_COMMAND.DOWNLOAD;
  const has = Boolean(state.item && typeof state.item.id === 'string' && state.item.id);
  const dT = dB ? 'Preparing download…' : has ? 'Download offline' : 'Load a title to download it';
  setBtn(els.db, has, dB, dB ? 'Downloading…' : 'Download', dT);

  const nB = busyCommand === PLAYER_COMMAND.PLAY_NEXT;
  const nT = typeof state.upNextItem?.title === 'string' ? state.upNextItem.title : '';
  const hasN = Boolean(state.upNextItem?.id && nT);
  const nText = hasN ? `Play next: ${nT}` : 'No next item queued';
  setBtn(els.nb, hasN, nB, nB ? 'Loading…' : 'Play Next', nB ? 'Starting next title…' : nText);
};

export const hasActiveMedia = (els: PlayerElements, state: PlayerViewState): boolean => {
  return Boolean(
    state.isLive
      || state.durationSec > 0
      || state.status === PLAYBACK_STATUS.PLAYING
      || state.status === PLAYBACK_STATUS.PAUSED
      || state.status === PLAYBACK_STATUS.BUFFERING
      || state.status === PLAYBACK_STATUS.ENDED
      || els.video?.currentSrc
      || els.video?.src,
  );
};

export const syncStatusAndButtons = (
  els: PlayerElements,
  state: PlayerViewState,
  busyCommand?: string | null,
  skipUi?: SkipUiState,
): void => {
  els.title.textContent = state.item?.title || 'Media Player';
  const liveEdge = state.liveEdgeSec ?? (state.durationSec > 0 ? state.durationSec : null);
  const behindLiveSec = state.isLive && liveEdge !== null ? Math.max(0, liveEdge - (state.positionSec || 0)) : 0;

  const loadingState: LoadingState = state.loadingState ?? (state.status === PLAYBACK_STATUS.BUFFERING ? LOADING_STATE.BUFFERING : LOADING_STATE.IDLE);
  syncLoadingOverlay(els, loadingState);

  const pillStatus = loadingState === LOADING_STATE.IDLE ? state.status || PLAYBACK_STATUS.IDLE : loadingState;
  els.pill.textContent = state.isLive
    ? behindLiveSec > 5 ? `LIVE (-${formatTimecode(behindLiveSec)})` : 'LIVE'
    : `${String(pillStatus).toUpperCase()} · ${state.playMethod || PLAY_METHOD.DIRECT_STREAM}`;
  els.pill.className = state.isLive ? 'pill live' : 'pill';

  const playing = state.status === PLAYBACK_STATUS.PLAYING;
  const mediaLoaded = hasActiveMedia(els, state);
  syncPauseOverlay(els, state, loadingState, mediaLoaded);

  els.btnPlay.textContent = playing ? 'Pause' : 'Play';
  els.btnPlay.setAttribute?.('data-playing', playing ? 'true' : 'false');
  els.btnPlay.setAttribute?.('aria-label', playing ? 'Pause (Space / K)' : 'Play (Space / K)');
  if (!playing) els.stage?.setAttribute?.(PLAYER_DATA_ATTR.HUD_HIDDEN, 'false');

  for (const btn of [els.btnFrameBack, els.btnFrameFwd]) {
    if (!btn) continue;
    btn.disabled = !mediaLoaded;
    btn.setAttribute?.('aria-disabled', mediaLoaded ? 'false' : 'true');
  }

  if (els.btnAutoplay) {
    const autoOn = Boolean(state.autoplayNext);
    els.btnAutoplay.textContent = autoOn ? 'Autoplay: On' : 'Autoplay: Off';
    els.btnAutoplay.setAttribute?.('aria-pressed', autoOn ? 'true' : 'false');
    els.btnAutoplay.title = autoOn ? 'Autoplay Next: On' : 'Autoplay Next: Off';
  }

  if (els.btnJumpLive) {
    els.btnJumpLive.style.display = state.isLive && behindLiveSec > 5 ? 'inline-block' : 'none';
    els.btnJumpLive.textContent = `Jump to Live (-${formatTimecode(behindLiveSec)})`;
  }
  els.selRate.value = String(state.playbackRate || 1);
  syncSkipControls(els, state, skipUi);

  if (els.ratingOverlay) {
    const ratingCode = state.contentRating?.rating || state.item?.rating || '';
    const visibleSec = state.contentRating?.visibleSec ?? 8;
    const showRating = Boolean(ratingCode && ratingCode !== 'NR' && playing && (state.positionSec || 0) <= visibleSec);
    els.ratingOverlay.style.display = showRating ? 'block' : 'none';
    if (showRating) {
      const desc = state.contentRating?.descriptors?.length ? ` · ${state.contentRating.descriptors.join(', ')}` : '';
      els.ratingOverlay.textContent = `Rated ${ratingCode}${desc}`;
    }
  }

  syncCmd(els, state, busyCommand);
};

export const syncBanners = (
  els: PlayerElements,
  state: PlayerViewState,
  errorMessage: string,
  busyCommand?: string | null,
  upNextDismissed = false,
): void => {
  els.adBanner.style.display = state.activeAdBreak ? 'flex' : 'none';
  if (state.activeAdBreak) els.adBanner.textContent = `Ad Break (${state.activeAdBreak.remainingSec || 15}s) — Seek locked`;

  const upNext = state.upNextItem;
  const title = typeof upNext?.title === 'string' ? upNext.title : '';
  const hasUpNext = Boolean(upNext?.id && title);
  const nextSlotVisible = els.nextEpisodeSlot?.hidden === false;

  const showUpNext = hasUpNext && !upNextDismissed && !state.isLive && !state.activeAdBreak && !nextSlotVisible && (state.upNextCountdownSec > 0 || state.status === 'ended');
  els.upNextBanner.style.display = showUpNext ? 'flex' : 'none';
  els.upNextText.textContent = showUpNext ? `Up Next: ${title}${state.upNextCountdownSec > 0 ? ` in ${state.upNextCountdownSec}s` : ''}` : '';
  syncCmd(els, state, busyCommand);

  els.errBanner.style.display = errorMessage ? 'flex' : 'none';
  if (errorMessage) els.errBanner.textContent = `Playback Error: ${errorMessage}`;
  syncErrorOverlay(els, errorMessage);
};

export const syncQos = (
  els: PlayerElements,
  state: PlayerViewState,
  qos: QosMetrics | null,
  driver: PlayerDriverLike | null,
  showQos: boolean,
): void => {
  const q = qos || driver?.getQos?.();
  if (!showQos || !q) { els.qosBar.textContent = ''; return; }
  const stats = driver?.getActiveAdapter?.()?.getStats?.();
  const estBw = stats && typeof stats === 'object' ? readRecordNumber(stats, 'estimatedBandwidth') : undefined;
  const bw = estBw ? ` · estBw=${Math.round(estBw / 1000)}kbps` : '';
  els.qosBar.textContent = `QoS: engine=${q.activeEngine} · playMethod=${state.playMethod || 'DirectStream'} · rebuffers=${q.rebufferCount} · gapJumps=${q.gapJumpCount}${bw}`;
};
