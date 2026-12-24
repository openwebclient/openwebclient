import type { QosMetrics } from '@openwebclient/media-core/types';
import type { LoadingState, PlayerDriverLike, PlayerViewState } from './constants.ts';
import { resolveStateSeekBounds } from './playerSeek.ts';
import { formatTimecode, type PlayerElements } from './template.ts';

export type { PlayerDriverLike } from './constants.ts';
export { scheduleSubtitleUnavailableReset, syncCaption, type CaptionSyncContext } from './playerCaptionSync.ts';

export function extractTextTrackLabels(
  adapterTracks?: ReadonlyArray<{ language?: string; label?: string | null; originalTextId?: string | null }> | null,
  video?: { textTracks?: ArrayLike<{ kind?: string; language?: string; label?: string }> } | null,
): string[] {
  const out = new Set<string>();
  for (const t of adapterTracks ?? []) {
    const v = (t.language && t.language !== 'und' ? t.language : t.originalTextId || t.label || 'cc').trim();
    if (v) out.add(v);
  }
  for (const t of Array.from(video?.textTracks ?? [])) {
    if (t.kind && t.kind !== 'subtitles' && t.kind !== 'captions') continue;
    const v = (t.language || t.label || '').trim();
    if (v) out.add(v);
  }
  return Array.from(out);
}

export function syncSelectOptions(
  selectEl: HTMLSelectElement | null | undefined,
  list: ReadonlyArray<string>,
  selected: string,
  prefix: string,
): void {
  if (!selectEl) return;

  const signature = list.join('|');
  if (selectEl.getAttribute('data-sig') !== signature) {
    selectEl.setAttribute('data-sig', signature);
    selectEl.innerHTML = '';
    if (typeof document !== 'undefined') {
      for (const value of list) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = `${prefix}: ${value}`;
        selectEl.appendChild(opt);
      }
    }
  }

  selectEl.value = selected;
}

function hasActiveMedia(els: PlayerElements, state: PlayerViewState): boolean {
  return Boolean(
    state.isLive ||
      state.durationSec > 0 ||
      state.status === 'playing' ||
      state.status === 'paused' ||
      state.status === 'buffering' ||
      state.status === 'ended' ||
      els.video?.currentSrc ||
      els.video?.src,
  );
}

export function syncTimeline(els: PlayerElements, state: PlayerViewState): void {
  const pos = state.positionSec || 0;
  const dur = state.durationSec || 0;

  const liveBounds = state.isLive ? resolveStateSeekBounds(state) : null;
  const minVal = liveBounds ? liveBounds.start : 0;
  const maxVal = liveBounds ? liveBounds.end : dur > 0 ? dur : 100;
  const mediaLoaded = hasActiveMedia(els, state);

  els.timeCurrent.textContent = formatTimecode(pos);
  els.timeDuration.textContent = dur > 0 ? formatTimecode(dur) : '--:--';
  els.scrubber.min = String(minVal);
  els.scrubber.max = String(maxVal);
  els.scrubber.step = 'any';
  els.scrubber.value = String(Math.min(maxVal, Math.max(minVal, pos)));

  // Derive the fill from the input's sanitized value so the gradient always tracks the thumb,
  // even on short live DVR windows where coarse range steps would misalign the dot.
  const thumbVal = Number(els.scrubber.value);
  const clamped = Number.isFinite(thumbVal)
    ? Math.min(maxVal, Math.max(minVal, thumbVal))
    : Math.min(maxVal, Math.max(minVal, pos));
  const span = Math.max(0, maxVal - minVal);
  const pct = span > 0 ? Math.min(100, Math.max(0, ((clamped - minVal) / span) * 100)) : 0;

  els.scrubber.disabled = !mediaLoaded;
  els.scrubber.setAttribute?.('aria-disabled', mediaLoaded ? 'false' : 'true');
  els.scrubber.title = mediaLoaded ? 'Seek timeline' : 'Load a media source to enable scrubbing';
  els.scrubber.style?.setProperty?.('--progress-pct', `${pct.toFixed(2)}%`);
}

const LOADING_LABELS: Readonly<Record<LoadingState, string>> = Object.freeze({
  idle: '',
  loading: 'Loading stream…',
  seeking: 'Seeking…',
  buffering: 'Buffering…',
});

export function syncStatusAndButtons(els: PlayerElements, state: PlayerViewState): void {
  els.title.textContent = state.item?.title || 'Media Player';
  const liveEdge = state.liveEdgeSec ?? (state.durationSec > 0 ? state.durationSec : null);
  const behindLiveSec = state.isLive && liveEdge !== null ? Math.max(0, liveEdge - (state.positionSec || 0)) : 0;

  const loadingState: LoadingState =
    state.loadingState ?? (state.status === 'buffering' ? 'buffering' : 'idle');
  const loadingLabel = LOADING_LABELS[loadingState] ?? '';
  if (els.loadingOverlay) {
    els.loadingOverlay.style.display = loadingState === 'idle' ? 'none' : 'flex';
    els.loadingOverlay.setAttribute?.('aria-hidden', loadingState === 'idle' ? 'true' : 'false');
    els.loadingOverlay.setAttribute?.('data-state', loadingState);
  }
  if (els.loadingLabel) els.loadingLabel.textContent = loadingLabel;
  els.stage?.setAttribute?.('data-loading', loadingState);

  const pillStatus = loadingState === 'loading'
    ? 'loading'
    : loadingState === 'seeking'
      ? 'seeking'
      : loadingState === 'buffering'
        ? 'buffering'
        : state.status || 'idle';
  els.pill.textContent = state.isLive
    ? behindLiveSec > 5 ? `LIVE (-${formatTimecode(behindLiveSec)})` : 'LIVE'
    : `${String(pillStatus).toUpperCase()} · ${state.playMethod || 'DirectStream'}`;
  els.pill.className = state.isLive ? 'pill live' : 'pill';

  const playing = state.status === 'playing';
  const mediaLoaded = hasActiveMedia(els, state);
  els.btnPlay.textContent = playing ? 'Pause' : 'Play';
  els.btnPlay.setAttribute?.('data-playing', playing ? 'true' : 'false');
  els.btnPlay.setAttribute?.('aria-label', playing ? 'Pause (Space / K)' : 'Play (Space / K)');
  if (!playing) els.stage?.setAttribute?.('data-hud-hidden', 'false');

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
  els.btnSkip.style.display = state.activeSkipSegment ? 'inline-block' : 'none';
  if (state.activeSkipSegment) els.btnSkip.textContent = `Skip ${state.activeSkipSegment.label || 'Segment'}`;

  if (els.ratingOverlay) {
    const ratingCode = state.contentRating?.rating || state.item?.rating || '';
    const visibleSec = state.contentRating?.visibleSec ?? 8;
    const showRating = Boolean(ratingCode && ratingCode !== 'NR' && state.status === 'playing' && (state.positionSec || 0) <= visibleSec);
    els.ratingOverlay.style.display = showRating ? 'block' : 'none';
    if (showRating) {
      const desc = state.contentRating?.descriptors?.length ? ` · ${state.contentRating.descriptors.join(', ')}` : '';
      els.ratingOverlay.textContent = `Rated ${ratingCode}${desc}`;
    }
  }
}

export function syncTrackSelectors(els: PlayerElements, state: PlayerViewState): void {
  const audioList = state.audioTracks && state.audioTracks.length > 0 ? state.audioTracks : ['Default'];
  const subList = state.subtitleTracks && state.subtitleTracks.length > 0 ? state.subtitleTracks : ['off'];
  const selectedAudio = audioList.includes(state.audioTrack) ? state.audioTrack : (audioList[0] ?? 'Default');
  const selectedSub = subList.includes(state.subtitleTrack) ? state.subtitleTrack : 'off';

  syncSelectOptions(els.selAudio, audioList, selectedAudio, 'Audio');
  syncSelectOptions(els.selSub, subList, selectedSub, 'CC');

  const audioLocked = audioList.length <= 1;
  els.selAudio.disabled = audioLocked;
  els.selAudio.setAttribute?.('aria-disabled', audioLocked ? 'true' : 'false');
  els.selAudio.title = audioLocked ? 'Single audio track available' : 'Audio Track';

  const subLocked = subList.length <= 1 && subList[0] === 'off';
  els.selSub.disabled = subLocked;
  els.selSub.setAttribute?.('aria-disabled', subLocked ? 'true' : 'false');
  els.selSub.title = subLocked ? 'No subtitle tracks available for this stream' : 'Subtitles / Captions (C)';
}

export function syncBanners(els: PlayerElements, state: PlayerViewState, errorMessage: string): void {
  els.adBanner.style.display = state.activeAdBreak ? 'flex' : 'none';
  if (state.activeAdBreak) els.adBanner.textContent = `Ad Break (${state.activeAdBreak.remainingSec || 15}s) — Seek locked`;

  const showUpNext = Boolean(state.upNextItem && state.upNextCountdownSec > 0);
  els.upNextBanner.style.display = showUpNext ? 'flex' : 'none';
  if (showUpNext && state.upNextItem) els.upNextText.textContent = `Up Next: ${state.upNextItem.title ?? ''} in ${state.upNextCountdownSec}s`;

  els.errBanner.style.display = errorMessage ? 'flex' : 'none';
  if (errorMessage) els.errBanner.textContent = `Playback Error: ${errorMessage}`;
}

export function syncQos(els: PlayerElements, state: PlayerViewState, qos: QosMetrics | null, driver: PlayerDriverLike | null, showQos: boolean): void {
  const q = qos || driver?.getQos?.();
  if (!showQos || !q) { els.qosBar.textContent = ''; return; }
  const stats = driver?.getActiveAdapter?.()?.getStats?.() as { estimatedBandwidth?: number } | null | undefined;
  const bw = stats?.estimatedBandwidth ? ` · estBw=${Math.round(stats.estimatedBandwidth / 1000)}kbps` : '';
  els.qosBar.textContent = `QoS: engine=${q.activeEngine} · playMethod=${state.playMethod || 'DirectStream'} · rebuffers=${q.rebufferCount} · gapJumps=${q.gapJumpCount}${bw}`;
}
