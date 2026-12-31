import type { SubtitleCue } from '@openwebclient/data-types/player';

/** Player-ready skip segment normalized from server ticks to whole seconds. */
export interface NormalizedMediaSegment {
  label: string;
  startSec: number;
  endSec: number;
}

/** Raw Jellyfin 10.10+ `/MediaSegments` record using 100-nanosecond server ticks. */
export interface RawJellyfinMediaSegment {
  Id?: string;
  Type?: string;
  StartTicks?: number;
  EndTicks?: number;
}

/** Shifts subtitle cues by `offsetMs`, clamping timestamps at `0` seconds. */
export const applySubtitleDelayOffset = (
  cues: ReadonlyArray<SubtitleCue>,
  offsetMs: number,
): SubtitleCue[] => {
  const deltaSec = (Number.isFinite(offsetMs) ? offsetMs : 0) / 1000;
  return cues.map((cue) => {
    const startSec = Number.isFinite(cue.startSec) ? Math.max(0, cue.startSec + deltaSec) : 0;
    const rawEnd = Number.isFinite(cue.endSec) ? Math.max(0, cue.endSec + deltaSec) : startSec;
    return { ...cue, startSec, endSec: Math.max(startSec, rawEnd) };
  });
};

/** Joins primary and secondary subtitle cue strings for dual-subtitle display. */
export const mergeDualSubtitleCues = (
  primaryText: string | null,
  secondaryText: string | null,
): string => {
  return [primaryText?.trim(), secondaryText?.trim()].filter(Boolean).join('\n');
};

/**
 * Normalizes Jellyfin 10.10+ `/MediaSegments/{itemId}` records into
 * standard player `SkipSegment` entries (Intro, Recap, Outro, Commercial).
 */
export const normalizeMediaSegments = (
  segments: ReadonlyArray<RawJellyfinMediaSegment>,
): NormalizedMediaSegment[] => {
  return segments
    .filter((s) => (
      typeof s.StartTicks === 'number' && Number.isFinite(s.StartTicks) &&
      typeof s.EndTicks === 'number' && Number.isFinite(s.EndTicks) &&
      s.EndTicks > s.StartTicks
    ))
    .map((s) => {
      const kind = String(s.Type || 'Intro');
      return {
        label: `Skip ${kind}`,
        startSec: Math.round((s.StartTicks ?? 0) / 10_000_000),
        endSec: Math.round((s.EndTicks ?? 0) / 10_000_000),
      };
    });
};

/** Builds an external native player deep link (`vlc://`, `mpv://`, or `infuse://`). */
export const buildExternalPlayerUrl = (
  player: 'vlc' | 'mpv' | 'infuse',
  streamUrl: string,
): string => {
  const cleanUrl = streamUrl.trim();
  if (player === 'vlc') return `vlc://${cleanUrl}`;
  if (player === 'mpv') return `mpv://${cleanUrl}`;
  return `infuse://x-callback-url/play?url=${encodeURIComponent(cleanUrl)}`;
};
