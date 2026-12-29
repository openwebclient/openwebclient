import type { JsonHttpRequest, SkipSegment } from '@openwebclient/data-types';

/** Normalized media segment type mapped from Jellyfin `/MediaSegments` or IntroSkipper. */
export type MediaSegmentKind = 'intro' | 'outro' | 'recap' | 'preview' | 'ad' | 'unknown';

/** Extended media segment descriptor preserving normalized kind and raw tick boundaries. */
export interface NormalizedMediaSegment extends SkipSegment {
  readonly id?: string;
  readonly type: MediaSegmentKind;
  readonly startTicks: number;
  readonly endTicks: number;
}

interface RawMediaSegmentsResponse {
  Items?: ReadonlyArray<{ Id?: string; Type?: string; StartTicks?: number; EndTicks?: number }>;
}

interface RawIntroSkipperResponse {
  IntroStart?: number;
  IntroEnd?: number;
  CreditsStart?: number;
  CreditsEnd?: number;
}

const TICKS_PER_SECOND = 10_000_000;

const normalizeSegmentKind = (rawType: string | undefined): { type: MediaSegmentKind; label: string } => {
  const lowered = String(rawType || 'intro').toLowerCase();
  if (lowered.includes('recap')) return { type: 'recap', label: 'Skip Recap' };
  if (lowered.includes('outro') || lowered.includes('credit')) return { type: 'outro', label: 'Skip Credits' };
  if (lowered.includes('commercial') || lowered.includes('ad')) return { type: 'ad', label: 'Skip Ad' };
  if (lowered.includes('preview')) return { type: 'preview', label: 'Skip Preview' };

  return lowered.includes('intro') ? { type: 'intro', label: 'Skip Intro' } : { type: 'unknown', label: 'Skip Segment' };
};

const buildLegacySegment = (type: MediaSegmentKind, label: string, startSec: number, endSec: number): NormalizedMediaSegment => {
  return {
    type,
    label,
    startSec: Math.round(startSec),
    endSec: Math.round(endSec),
    startTicks: Math.round(startSec * TICKS_PER_SECOND),
    endTicks: Math.round(endSec * TICKS_PER_SECOND),
  };
};

const fetchMediaSegmentsApi = async (request: JsonHttpRequest, encodedId: string): Promise<NormalizedMediaSegment[]> => {
  try {
    const res = await request<RawMediaSegmentsResponse>('GET', `/MediaSegments/${encodedId}`);
    const items = Array.isArray(res.Items) ? res.Items : [];

    return items
      .filter((s) => typeof s.StartTicks === 'number' && typeof s.EndTicks === 'number' && s.EndTicks > s.StartTicks)
      .map((s) => {
        const startTicks = s.StartTicks ?? 0;
        const endTicks = s.EndTicks ?? 0;
        const meta = normalizeSegmentKind(s.Type);

        return {
          ...(typeof s.Id === 'string' && s.Id ? { id: s.Id } : {}),
          type: meta.type,
          label: meta.label,
          startSec: Math.round(startTicks / TICKS_PER_SECOND),
          endSec: Math.round(endTicks / TICKS_PER_SECOND),
          startTicks,
          endTicks,
        };
      });
  } catch {
    return [];
  }
};

/** Fetches skip-intro/outro/recap segments via Jellyfin 10.10 `/MediaSegments` or legacy intro-skipper plugin. */
export const fetchMediaSegments = async (request: JsonHttpRequest, itemId: string): Promise<NormalizedMediaSegment[]> => {
  const encodedId = encodeURIComponent(itemId);
  const modern = await fetchMediaSegmentsApi(request, encodedId);
  if (modern.length > 0) return modern;

  try {
    const legacy = await request<RawIntroSkipperResponse>('GET', `/Episode/${encodedId}/IntroTimestamps`);
    const fallback: NormalizedMediaSegment[] = [];

    if (typeof legacy.IntroStart === 'number' && typeof legacy.IntroEnd === 'number' && legacy.IntroEnd > legacy.IntroStart) {
      fallback.push(buildLegacySegment('intro', 'Skip Intro', legacy.IntroStart, legacy.IntroEnd));
    }
    if (typeof legacy.CreditsStart === 'number' && typeof legacy.CreditsEnd === 'number' && legacy.CreditsEnd > legacy.CreditsStart) {
      fallback.push(buildLegacySegment('outro', 'Skip Credits', legacy.CreditsStart, legacy.CreditsEnd));
    }
    return fallback;
  } catch {
    return [];
  }
};

/** Fetches canonical `SkipSegment[]` (`{ label, startSec, endSec }`) for playback info responses. */
export const fetchJellyfinSkipSegments = async (request: JsonHttpRequest, itemId: string): Promise<SkipSegment[]> => {
  const segments = await fetchMediaSegments(request, itemId);
  return segments.map(({ label, startSec, endSec }) => ({ label, startSec, endSec }));
};
