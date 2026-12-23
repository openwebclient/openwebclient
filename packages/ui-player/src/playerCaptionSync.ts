import { formatSubtitleStyleCss, getActiveCues } from '@openwebclient/media-core/subtitleParser';
import type { SubtitleCue } from '@openwebclient/media-core/types';
import {
  DEFAULT_SUBTITLE_DIAGNOSTICS,
  type PlayerViewState,
  type SubtitleDiagnostics,
} from './constants.ts';
import type { PlayerElements } from './template.ts';

/** Live stream & subtitle pipeline metadata used to compute `SubtitleDiagnostics`. */
export interface CaptionSyncContext {
  liveStartPosSec?: number | null;
  streamTextTracks?: ReadonlyArray<string>;
  subtitleLoadError?: { kind: 'fetch-error' | 'parse-error' | 'render-error'; message: string } | null;
  hasAssBridge?: boolean;
}

/** Synchronizes active WebVTT/native/ASS captions and subtitle status banners into shadow DOM. */
export function syncCaption(
  els: PlayerElements,
  state: PlayerViewState,
  manualCaption: string,
  cues: ReadonlyArray<SubtitleCue>,
  liveCtx?: CaptionSyncContext,
): SubtitleDiagnostics {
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
      let active = getActiveCues(cues, pos);
      const startOffset = liveCtx?.liveStartPosSec ?? null;
      if (active.length === 0 && state.isLive && startOffset !== null && startOffset > 0) {
        active = getActiveCues(cues, Math.max(0, pos - startOffset));
      }
      text = active.map((c) => c.text).join('\n');
    }

    const nativeTracks = els.video?.textTracks;
    let hasShowingNative = false;

    if (nativeTracks && nativeTracks.length > 0) {
      const normTrack = track.toLowerCase();
      const baseTrack = normTrack.split('-')[0] || normTrack;

      const ordered = Array.from(nativeTracks).sort((a, b) => {
        const aMatch =
          a.mode === 'showing' ||
          String(a.language || '').toLowerCase() === normTrack ||
          String(a.language || '').toLowerCase().split('-')[0] === baseTrack
            ? 0
            : 1;
        const bMatch =
          b.mode === 'showing' ||
          String(b.language || '').toLowerCase() === normTrack ||
          String(b.language || '').toLowerCase().split('-')[0] === baseTrack
            ? 0
            : 1;
        return aMatch - bMatch;
      });

      for (const nt of ordered) {
        if (nt.mode === 'showing') hasShowingNative = true;
        if (!text && (nt.mode === 'hidden' || nt.mode === 'showing') && nt.activeCues && nt.activeCues.length > 0) {
          text = Array.from(nt.activeCues)
            .map((c) => ('text' in c && typeof c.text === 'string' ? c.text : ''))
            .filter(Boolean)
            .join('\n');
        }
      }
    }

    const hasStreamTrack = (liveCtx?.streamTextTracks?.length ?? 0) > 0;
    if (liveCtx?.subtitleLoadError) {
      diag = Object.freeze({
        status: liveCtx.subtitleLoadError.kind,
        track,
        message: `Subtitles (${track}) · ${liveCtx.subtitleLoadError.kind.replace('-', ' ')}: ${liveCtx.subtitleLoadError.message}`,
        cueCount: cues.length,
        sourceKind: 'none',
      });
    } else if (liveCtx?.hasAssBridge) {
      diag = Object.freeze({ status: 'active-ass', track, message: '', cueCount: cues.length, sourceKind: 'sidecar-ass' });
    } else if (cues.length > 0) {
      diag = Object.freeze({ status: 'active-cues', track, message: '', cueCount: cues.length, sourceKind: 'sidecar-vtt' });
    } else if (hasShowingNative || hasStreamTrack) {
      diag = Object.freeze({ status: 'active-native', track, message: '', cueCount: 0, sourceKind: 'embedded-stream' });
    } else {
      const msg = state.isLive
        ? `CC (${track}) · Broadcast provides no embedded caption track`
        : `CC (${track}) · Source provides no subtitle track for this title`;
      diag = Object.freeze({ status: 'source-unavailable', track, message: msg, cueCount: 0, sourceKind: 'none' });
    }
  }

  if (statusEl) {
    const showStatus = Boolean(diag.message);
    statusEl.style.display = showStatus ? 'block' : 'none';
    statusEl.textContent = diag.message;
    statusEl.setAttribute?.('data-severity', diag.status === 'source-unavailable' ? 'warn' : diag.message ? 'error' : 'ok');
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
}

/** Arms a 4s auto-dismiss timer when a stream lacks subtitles so warning banners never persist forever. */
export function scheduleSubtitleUnavailableReset(
  host: {
    _subStatusTimer?: ReturnType<typeof setTimeout> | null;
    _els: PlayerElements | null;
    _state: PlayerViewState;
    _subtitleDiag: SubtitleDiagnostics;
    updateTrackSelectors(): void;
  },
  diag: SubtitleDiagnostics,
): void {
  if (diag.status !== 'source-unavailable') {
    if (host._subStatusTimer) {
      clearTimeout(host._subStatusTimer);
      host._subStatusTimer = null;
    }
    return;
  }

  if (host._subStatusTimer) return;

  const timer = setTimeout(() => {
    host._subStatusTimer = null;
    if (host._els?.subtitleStatus) {
      host._els.subtitleStatus.style.display = 'none';
      host._els.subtitleStatus.textContent = '';
    }

    const hasPlayable = host._state.subtitleTracks.some((t) => t && t !== 'off');
    if (!hasPlayable && host._state.subtitleTrack !== 'off') {
      host._state = { ...host._state, subtitleTrack: 'off' };
      host._subtitleDiag = DEFAULT_SUBTITLE_DIAGNOSTICS;
      host.updateTrackSelectors();
    }
  }, 4000);

  if (typeof timer === 'object' && timer !== null && 'unref' in timer && typeof timer.unref === 'function') {
    timer.unref();
  }
  host._subStatusTimer = timer;
}
