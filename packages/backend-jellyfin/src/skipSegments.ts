import type { JsonHttpRequest, SkipSegment } from '@openwebclient/backend-contract/types';

interface RawMediaSegmentsResponse {
  Items?: ReadonlyArray<{ Type?: string; StartTicks?: number; EndTicks?: number }>;
}

interface RawIntroSkipperResponse {
  IntroStart?: number;
  IntroEnd?: number;
  CreditsStart?: number;
  CreditsEnd?: number;
}

const TICKS_PER_SECOND = 10_000_000;

function normalizeSegmentLabel(rawType: string | undefined): string {
  const lowered = String(rawType || 'intro').toLowerCase();
  if (lowered.includes('recap')) return 'Skip Recap';
  if (lowered.includes('outro') || lowered.includes('credit')) return 'Skip Credits';
  if (lowered.includes('commercial') || lowered.includes('ad')) return 'Skip Ad';
  if (lowered.includes('preview')) return 'Skip Preview';
  return 'Skip Intro';
}

async function fetchMediaSegmentsApi(
  request: JsonHttpRequest,
  encodedId: string,
): Promise<SkipSegment[]> {
  try {
    const res = await request<RawMediaSegmentsResponse>('GET', `/MediaSegments/${encodedId}`);
    const items = Array.isArray(res.Items) ? res.Items : [];
    return items
      .filter((s) => typeof s.StartTicks === 'number' && typeof s.EndTicks === 'number' && s.EndTicks > s.StartTicks)
      .map((s) => ({
        label: normalizeSegmentLabel(s.Type),
        startSec: Math.round((s.StartTicks ?? 0) / TICKS_PER_SECOND),
        endSec: Math.round((s.EndTicks ?? 0) / TICKS_PER_SECOND),
      }));
  } catch {
    return [];
  }
}

/** Fetches skip-intro/credits segments via Jellyfin 10.10 `/MediaSegments` or legacy intro-skipper plugin. */
export async function fetchJellyfinSkipSegments(
  request: JsonHttpRequest,
  itemId: string,
): Promise<SkipSegment[]> {
  const encodedId = encodeURIComponent(itemId);
  const modern = await fetchMediaSegmentsApi(request, encodedId);
  if (modern.length > 0) return modern;

  try {
    const legacy = await request<RawIntroSkipperResponse>('GET', `/Episode/${encodedId}/IntroTimestamps`);
    const fallback: SkipSegment[] = [];
    if (typeof legacy.IntroStart === 'number' && typeof legacy.IntroEnd === 'number' && legacy.IntroEnd > legacy.IntroStart) {
      fallback.push({ label: 'Skip Intro', startSec: Math.round(legacy.IntroStart), endSec: Math.round(legacy.IntroEnd) });
    }
    if (typeof legacy.CreditsStart === 'number' && typeof legacy.CreditsEnd === 'number' && legacy.CreditsEnd > legacy.CreditsStart) {
      fallback.push({ label: 'Skip Credits', startSec: Math.round(legacy.CreditsStart), endSec: Math.round(legacy.CreditsEnd) });
    }
    return fallback;
  } catch {
    return [];
  }
}
