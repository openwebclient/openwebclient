import type { VideoQualityLevel } from '@openwebclient/data-types/player';
import type { ShakaPlayerInstanceLike } from './buildShakaConfig.ts';

/** Reads unique sorted video rendition heights (with peak bandwidth) advertised by Shaka Player. */
export const readShakaQualityLevels = (player: ShakaPlayerInstanceLike): VideoQualityLevel[] => {
  if (typeof player.getVariantTracks !== 'function') return [];
  const byHeight = new Map<number, VideoQualityLevel>();

  for (const track of player.getVariantTracks()) {
    const height = Math.round(Number(track?.height));
    if (!Number.isFinite(height) || height <= 0) continue;

    const bandwidth = Number(track?.bandwidth);
    const hasBandwidth = Number.isFinite(bandwidth) && bandwidth > 0;
    const previous = byHeight.get(height);
    if (!previous || (hasBandwidth && bandwidth > (previous.bandwidth ?? 0))) {
      byHeight.set(height, hasBandwidth ? { height, bandwidth } : { height });
    }
  }

  return [...byHeight.values()].sort((a, b) => a.height - b.height);
};

/**
 * Applies a dynamic ABR height ceiling without reloading media.
 * `null` clears the ceiling back to Shaka's unconstrained ABR default (`Infinity`).
 */
export const applyShakaQualityCeiling = (player: ShakaPlayerInstanceLike, maxHeight: number | null): boolean => {
  if (typeof player.configure !== 'function') return false;
  const restriction = maxHeight === null ? Number.POSITIVE_INFINITY : Math.max(0, Math.round(maxHeight));
  try {
    const result = player.configure({ abr: { enabled: true, restrictions: { maxHeight: restriction } } });
    return result !== false;
  } catch {
    return false;
  }
};
