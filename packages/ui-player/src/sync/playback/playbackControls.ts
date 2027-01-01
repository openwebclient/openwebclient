import type { VideoQualityLevel } from '@openwebclient/media-core/types';
import type { PlayerDriverLike } from '../../constants.ts';
import { PLAYER_QUALITY_CEILING, PLAYER_QUALITY_CEILINGS } from '../../playerEnums.ts';
import type { PlayerQualityCeiling } from '../playerPreferencesSchema.ts';

/** Inclusive supported playback rate bounds shared with the preferences schema. */
export const MIN_PLAYBACK_SPEED = 0.25;
/** Inclusive upper supported playback rate bound. */
export const MAX_PLAYBACK_SPEED = 4;
/** Selectable HUD playback speeds rendered in the speed selector. */
export const PLAYBACK_SPEED_OPTIONS: readonly number[] = Object.freeze([
  0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4,
]);
/** Supported persisted adaptive quality ceilings, including unconstrained `auto`. */
export const QUALITY_CEILING_OPTIONS: readonly PlayerQualityCeiling[] = PLAYER_QUALITY_CEILINGS;
/** Numeric height caps corresponding to each non-auto quality ceiling. */
export const QUALITY_CEILING_HEIGHTS: Readonly<Record<Exclude<PlayerQualityCeiling, typeof PLAYER_QUALITY_CEILING.AUTO>, number>> = Object.freeze({
  '480p': 480,
  '720p': 720,
  '1080p': 1080,
  '2160p': 2160,
});

/** Resolved adaptive quality capability plus a plain-language disabled reason when unavailable. */
export interface QualityAvailability {
  readonly available: boolean;
  readonly levels: ReadonlyArray<VideoQualityLevel>;
  readonly caps: ReadonlyArray<PlayerQualityCeiling>;
  readonly reason: string;
}

/** Converts selector strings or numbers into candidate rate input without coercing blanks. */
export const toPlaybackSpeedInput = (value: unknown): number => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim().length > 0) return Number(value);
  return Number.NaN;
};

/** Returns a finite in-range speed or the supplied fallback. */
export const normalizePlaybackSpeed = (value: unknown, fallback = 1): number => {
  const rate = toPlaybackSpeedInput(value);
  return Number.isFinite(rate) && rate >= MIN_PLAYBACK_SPEED && rate <= MAX_PLAYBACK_SPEED ? rate : fallback;
};

/** Formats a playback rate as compact multiplier text (`1.5x`, `1x`). */
export const formatPlaybackSpeed = (rate: number): string => {
  return `${Math.round(rate * 100) / 100}x`;
};

/** Returns true when a candidate matches a persisted quality ceiling value. */
export const isPlayerQualityCeiling = (value: unknown): value is PlayerQualityCeiling => {
  return QUALITY_CEILING_OPTIONS.some((ceiling) => ceiling === value);
};

/** Maps a persisted ceiling to a Shaka/max-height restriction (`null` for unconstrained Auto). */
export const qualityCeilingHeight = (ceiling: PlayerQualityCeiling): number | null => {
  return ceiling === PLAYER_QUALITY_CEILING.AUTO ? null : QUALITY_CEILING_HEIGHTS[ceiling];
};

/** Normalizes advertised adapter renditions into unique ascending positive heights. */
export const readAdapterQualityLevels = (adapter: { getQualityLevels?(): ReadonlyArray<VideoQualityLevel> } | null | undefined): VideoQualityLevel[] => {
  if (!adapter || typeof adapter.getQualityLevels !== 'function') return [];
  const raw = adapter.getQualityLevels();
  if (!Array.isArray(raw)) return [];

  const byHeight = new Map<number, VideoQualityLevel>();
  for (const level of raw) {
    const height = Math.round(Number(level?.height));
    if (!Number.isFinite(height) || height <= 0) continue;

    const bandwidth = Number(level?.bandwidth);
    const hasBandwidth = Number.isFinite(bandwidth) && bandwidth > 0;
    const previous = byHeight.get(height);
    if (!previous || (hasBandwidth && bandwidth > (previous.bandwidth ?? 0))) {
      byHeight.set(height, hasBandwidth ? { height, bandwidth } : { height });
    }
  }
  return [...byHeight.values()].sort((a, b) => a.height - b.height);
};

/** Resolves selectable caps for an active adaptive adapter or a plain-language disabled reason. */
export const resolveQualityAvailability = (driver: PlayerDriverLike | null | undefined): QualityAvailability => {
  const adapter = driver?.getActiveAdapter?.() ?? null;
  if (!adapter) {
    return { available: false, levels: [], caps: [], reason: 'Adaptive quality is unavailable for this stream.' };
  }
  if (typeof adapter.getQualityLevels !== 'function') {
    return { available: false, levels: [], caps: [], reason: 'This stream does not expose video quality levels.' };
  }

  const levels = readAdapterQualityLevels(adapter);
  if (levels.length === 0) {
    return { available: false, levels, caps: [], reason: 'This stream does not expose selectable quality levels.' };
  }
  if (typeof adapter.setQualityCeiling !== 'function') {
    return { available: false, levels, caps: [], reason: 'This player cannot change quality while playing.' };
  }
  if (levels.length <= 1) {
    return { available: false, levels, caps: [], reason: 'Only one video quality is available for this stream.' };
  }

  const minHeight = levels[0]?.height ?? 0;
  const maxHeight = levels[levels.length - 1]?.height ?? 0;

  const caps = QUALITY_CEILING_OPTIONS.filter((ceiling): ceiling is Exclude<PlayerQualityCeiling, typeof PLAYER_QUALITY_CEILING.AUTO> => {
    if (ceiling === PLAYER_QUALITY_CEILING.AUTO) return false;

    const height = QUALITY_CEILING_HEIGHTS[ceiling];
    return height >= minHeight && height <= maxHeight;
  });

  if (caps.length === 0) {
    return { available: false, levels, caps: [], reason: 'No selectable quality caps match this stream.' };
  }
  return { available: true, levels, caps, reason: '' };
};
