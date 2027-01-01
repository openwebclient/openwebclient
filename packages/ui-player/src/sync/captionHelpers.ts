import type { SubtitleRecoveryAction } from '@openwebclient/data-types/media';
import { DEFAULT_SUBTITLE_DIAGNOSTICS, type PlayerViewState, type SubtitleDiagnostics } from '../constants.ts';
import type { PlayerElements } from '../template.ts';
import { CAPTION_TRACK_MODE, SUBTITLE_STATUS_KIND, type SubtitleLoadErrorKind } from '../playerEnums.ts';
import { PLAYER_THRESHOLDS } from '../playerProtocol.ts';

/** Live stream & subtitle pipeline metadata used to compute `SubtitleDiagnostics`. */
export interface CaptionSyncContext {
  liveStartPosSec?: number | null;
  streamTextTracks?: ReadonlyArray<string>;
  fallbackActive?: boolean;
  subtitleLoadError?: {
    kind: SubtitleLoadErrorKind;
    message: string;
    action?: SubtitleRecoveryAction;
  } | null;
  hasAssBridge?: boolean;
}

/** Reads active native TextTrack cue text matching the selected language tag. */
export const readNativeTrackCaption = (
  nativeTracks: TextTrackList | undefined,
  track: string,
): { text: string; hasShowingNative: boolean } => {
  if (!nativeTracks || nativeTracks.length === 0) return { text: '', hasShowingNative: false };
  const normTrack = track.toLowerCase();
  const baseTrack = normTrack.split('-')[0] || normTrack;
  const score = (t: TextTrack): number => {
    const lang = String(t.language || '').toLowerCase();
    return t.mode === 'showing' || lang === normTrack || lang.split('-')[0] === baseTrack ? 0 : 1;
  };

  let text = '';
  let hasShowingNative = false;

  for (const nt of Array.from(nativeTracks).sort((a, b) => score(a) - score(b))) {
    if (nt.mode === 'showing') hasShowingNative = true;
    if (!text && (nt.mode === 'hidden' || nt.mode === 'showing') && nt.activeCues && nt.activeCues.length > 0) {
      text = Array.from(nt.activeCues)
        .map((c) => ('text' in c && typeof c.text === 'string' ? c.text : ''))
        .filter(Boolean)
        .join('\n');
    }
  }
  return { text, hasShowingNative };
};

/** Arms a 4s auto-dismiss timer when a stream lacks subtitles so warning banners never persist forever. */
export const scheduleSubtitleUnavailableReset = (
  host: {
    _subStatusTimer?: ReturnType<typeof setTimeout> | null;
    _els: PlayerElements | null;
    _state: PlayerViewState;
    _subtitleDiag: SubtitleDiagnostics;
    updateTrackSelectors(): void;
  },
  diag: SubtitleDiagnostics,
): void => {
  if (diag.status !== SUBTITLE_STATUS_KIND.SOURCE_UNAVAILABLE) {
    if (host._subStatusTimer) { clearTimeout(host._subStatusTimer); host._subStatusTimer = null; }
    return;
  }
  if (host._subStatusTimer) return;

  const timer = setTimeout(() => {
    host._subStatusTimer = null;
    if (host._els?.subtitleStatus) {
      host._els.subtitleStatus.style.display = 'none';
      host._els.subtitleStatus.textContent = '';
    }
    const hasPlayable = host._state.subtitleTracks.some((t) => t && t !== CAPTION_TRACK_MODE.OFF);
    if (!hasPlayable && host._state.subtitleTrack !== CAPTION_TRACK_MODE.OFF) {
      host._state = { ...host._state, subtitleTrack: CAPTION_TRACK_MODE.OFF };
      host._subtitleDiag = DEFAULT_SUBTITLE_DIAGNOSTICS;
      host.updateTrackSelectors();
    }
  }, PLAYER_THRESHOLDS.SUBTITLE_UNAVAILABLE_RESET_MS);

  if (typeof timer === 'object' && timer !== null && 'unref' in timer && typeof timer.unref === 'function') timer.unref();
  host._subStatusTimer = timer;
};
