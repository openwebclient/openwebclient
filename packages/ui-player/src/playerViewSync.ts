import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import { resolveStateSeekBounds } from './controllers/playerSeek.ts';
import { DEFAULT_SUBTITLE_DIAGNOSTICS, type PlayerViewState, type SubtitleDiagnostics, type VideoPlayerHostLike } from './constants.ts';
import { PLAYER_DOM_EVENT } from './playerProtocol.ts';
import type { PlayerElements } from './template.ts';
import { scheduleSubtitleUnavailableReset, syncCaption } from './sync/playerCaptionSync.ts';
import { hasActiveMedia } from './sync/playerStatusSync.ts';

export {
  scheduleSubtitleUnavailableReset,
  syncCaption,
  type CaptionSyncContext,
} from './sync/playerCaptionSync.ts';
export {
  syncBanners,
  syncQos,
  syncStatusAndButtons,
} from './sync/playerStatusSync.ts';
export { syncSelectOptions, syncTrackSelectors } from './sync/playerTrackSelectors.ts';
export { formatQualityCeiling, syncPlaybackControls } from './sync/playback/playbackControlsSync.ts';
export type { PlayerDriverLike } from './constants.ts';

/** Synchronizes captions, subtitle diagnostics, reset timer, and `sbc-subtitle-status` events for a host. */
export const updatePlayerCaption = (host: VideoPlayerHostLike & {
  _manualCaption?: string;
  _subtitleDiag: SubtitleDiagnostics;
  _subStatusTimer?: ReturnType<typeof setTimeout> | null;
  updateTrackSelectors(): void;
}): void => {
  if (host._state.subtitleTrack !== 'off') host._assBridge?.syncTime(host._state.positionSec);
  if (!host._els) return;

  const prev = host._subtitleDiag ?? DEFAULT_SUBTITLE_DIAGNOSTICS;
  const next = syncCaption(host._els, host._state, host._manualCaption ?? '', host._cues, {
    liveStartPosSec: host._liveStartPosSec ?? null,
    streamTextTracks: host._streamTextTracks ?? [],
    fallbackActive: Boolean(host._subtitleFallbackActive),
    subtitleLoadError: host._subtitleLoadError ?? null,
    hasAssBridge: Boolean(host._assBridge),
  });
  host._subtitleDiag = next;
  scheduleSubtitleUnavailableReset(host, next);

  if (prev.status !== next.status || prev.track !== next.track || prev.message !== next.message) {
    emitComponentEvent(host, PLAYER_DOM_EVENT.SUBTITLE_STATUS, { ...next });
  }
};

export const extractTextTrackLabels = (
  adapterTracks?: ReadonlyArray<{ language?: string; label?: string | null; originalTextId?: string | null }> | null,
  video?: { textTracks?: ArrayLike<{ kind?: string; language?: string; label?: string }> } | null,
): string[] => {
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
};

export const syncTimeline = (els: PlayerElements, state: PlayerViewState): void => {
  const pos = state.positionSec || 0;
  const dur = state.durationSec || 0;

  const liveBounds = state.isLive ? resolveStateSeekBounds(state) : null;
  const minVal = liveBounds ? liveBounds.start : 0;
  const maxVal = liveBounds ? liveBounds.end : dur > 0 ? dur : 100;
  const mediaLoaded = hasActiveMedia(els, state);

  els.timeCurrent.textContent = formatVal(pos);
  els.timeDuration.textContent = dur > 0 ? formatVal(dur) : '--:--';
  els.scrubber.min = String(minVal);
  els.scrubber.max = String(maxVal);
  els.scrubber.step = 'any';
  els.scrubber.value = String(Math.min(maxVal, Math.max(minVal, pos)));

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
};

const formatVal = (seconds: number): string => {
  const num = Number(seconds);
  const safe = Number.isFinite(num) ? Math.max(0, Math.floor(num)) : 0;
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);

  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
};
