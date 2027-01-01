import { applySubtitleOffset, formatSubtitleStyleCss, getActiveCues } from '@openwebclient/media-parsers/subtitles';
import type { SubtitleCue } from '@openwebclient/media-core/types';
import { DEFAULT_SUBTITLE_DIAGNOSTICS, type PlayerViewState, type SubtitleDiagnostics } from '../constants.ts';
import type { PlayerElements } from '../template.ts';
import { readNativeTrackCaption, type CaptionSyncContext } from './captionHelpers.ts';

export { scheduleSubtitleUnavailableReset, type CaptionSyncContext } from './captionHelpers.ts';

const resolveCaptionDiagnostics = (
  track: string,
  state: PlayerViewState,
  cueCount: number,
  hasShowingNative: boolean,
  liveCtx?: CaptionSyncContext,
): SubtitleDiagnostics => {
  const hasStreamTrack = (liveCtx?.streamTextTracks?.length ?? 0) > 0;
  if (liveCtx?.subtitleLoadError) {
    const kind = liveCtx.subtitleLoadError.kind;
    const action = liveCtx.subtitleLoadError.action ?? null;
    const actionTag = action ? ` [${action}]` : '';
    return Object.freeze({
      status: kind, track,
      message: `Subtitles (${track}) · ${kind.replace(/-/g, ' ')}: ${liveCtx.subtitleLoadError.message}${actionTag}`,
      cueCount, sourceKind: 'none', action,
    });
  }

  if (liveCtx?.hasAssBridge) return Object.freeze({ status: 'active-ass', track, message: '', cueCount, sourceKind: 'sidecar-ass', action: null });
  if (liveCtx?.fallbackActive && cueCount > 0) {
    return Object.freeze({
      status: 'fallback-active', track,
      message: `Subtitles (${track}) · Fallback active`,
      cueCount, sourceKind: 'sidecar-vtt', action: null,
    });
  }
  if (cueCount > 0) return Object.freeze({ status: 'active-cues', track, message: '', cueCount, sourceKind: 'sidecar-vtt', action: null });
  if (hasShowingNative || hasStreamTrack) return Object.freeze({ status: 'active-native', track, message: '', cueCount: 0, sourceKind: 'embedded-stream', action: null });

  const msg = state.isLive
    ? `CC (${track}) · Broadcast provides no embedded caption track`
    : `CC (${track}) · Source provides no subtitle track for this title`;
  return Object.freeze({ status: 'source-unavailable', track, message: msg, cueCount: 0, sourceKind: 'none', action: null });
};

/** Synchronizes active WebVTT/native/ASS captions and subtitle status banners into shadow DOM. */
export const syncCaption = (
  els: PlayerElements,
  state: PlayerViewState,
  manualCaption: string,
  cues: ReadonlyArray<SubtitleCue>,
  liveCtx?: CaptionSyncContext,
): SubtitleDiagnostics => {
  const el = els.caption;
  const statusEl = els.subtitleStatus;
  const track = state.subtitleTrack || 'off';
  const enabled = Boolean(track && track !== 'off');
  els.selSub?.setAttribute?.('data-cc-active', enabled ? 'true' : 'false');

  let text = manualCaption;
  let diag: SubtitleDiagnostics = DEFAULT_SUBTITLE_DIAGNOSTICS;

  if (enabled) {
    const pos = state.positionSec || 0;
    if (!text && cues.length > 0) {
      const effectiveCues = state.subtitleOffsetMs ? applySubtitleOffset(cues, state.subtitleOffsetMs) : cues;
      let active = getActiveCues(effectiveCues, pos);
      const startOffset = liveCtx?.liveStartPosSec ?? null;
      if (active.length === 0 && state.isLive && startOffset !== null && startOffset > 0) {
        active = getActiveCues(effectiveCues, Math.max(0, pos - startOffset));
      }
      text = active.map((c) => c.text).join('\n');
    }

    const native = readNativeTrackCaption(els.video?.textTracks, track);
    if (!text && native.text) text = native.text;
    diag = resolveCaptionDiagnostics(track, state, cues.length, native.hasShowingNative, liveCtx);
  }

  if (statusEl) {
    statusEl.style.display = diag.message ? 'block' : 'none';
    statusEl.textContent = diag.message;
    const severity = diag.status === 'source-unavailable' || diag.status === 'fallback-active'
      ? 'warn'
      : diag.message ? 'error' : 'ok';
    statusEl.setAttribute?.('data-severity', severity);
    statusEl.setAttribute?.('data-action', diag.action ?? '');
  }

  if (!text) {
    el.style.display = 'none';
    el.textContent = '';
    return diag;
  }

  const css = formatSubtitleStyleCss(state.subtitleStyle);
  el.style.display = 'block';
  el.style.fontSize = css.fontSize;
  el.style.backgroundColor = css.backgroundColor;

  el.style.textShadow = css.textShadow;
  el.style.color = css.color;
  el.textContent = text;
  return diag;
};
