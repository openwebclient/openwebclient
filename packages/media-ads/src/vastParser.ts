import type { AdPod } from './adBreakManager.ts';
import type { ParsedVastResponse, VastMediaFile, VastParsedAd } from './types.ts';

export type { ParsedVastResponse, VastMediaFile, VastParsedAd } from './types.ts';

const unwrapCdata = (raw: string): string => raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();

export const parseVastTimecodeSec = (raw: string | null | undefined, durationSec = 0): number | null => {
  if (!raw) return null;
  const s = raw.trim();
  if (!s || s.startsWith('-')) return null;

  if (s.endsWith('%')) {
    const pct = Number(s.slice(0, -1));
    return Number.isFinite(pct) && pct >= 0 && pct <= 100 && durationSec > 0 ? Math.round((pct / 100) * durationSec) : null;
  }

  const parts = s.split(':').map(Number);
  return parts.length === 3 && parts.every((n) => Number.isFinite(n) && n >= 0)
    ? (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0)
    : null;
};

const extractTagValues = (xml: string, tagName: string): string[] => {
  const re = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'gi');
  const results: string[] = [];
  for (let m: RegExpExecArray | null; (m = re.exec(xml)) !== null; ) {
    const val = unwrapCdata(m[1] ?? '');
    if (val) results.push(val);
  }
  return results;
};

const parseAttr = (attrBlock: string, name: string): string | null =>
  new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(attrBlock)?.[1] ?? null;

const numAttr = (attrs: string, key: string): Record<string, number> => {
  const n = Number(parseAttr(attrs, key));
  return Number.isFinite(n) && n > 0 ? { [key]: n } : {};
};

const buildVastResponse = (version: string, ads: VastParsedAd[]): ParsedVastResponse =>
  Object.freeze({
    version,
    ads,
    toAdPod: (podId = 'vast-pod-1'): AdPod => ({
      id: podId,
      ads: ads.filter((a) => a.durationSec > 0).map((a) => ({
        id: a.id,
        durationSec: a.durationSec,
        ...(a.skippableAfterSec !== undefined ? { skippableAfterSec: a.skippableAfterSec } : {}),
      })),
    }),
  });

/**
 * Clean-room VAST 3.0/4.x linear XML parser extracting durations, skipoffset,
 * media files, impression URLs, wrapper tags, and quartile/skip tracking beacons.
 */
export const parseVastXml = (xml: string): ParsedVastResponse => {
  const source = String(xml || '');
  const version = /<VAST\b[^>]*\bversion\s*=\s*["']([^"']+)["']/i.exec(source)?.[1] ?? '4.0';
  const ads: VastParsedAd[] = [];
  const adRe = /<Ad\b([^>]*)>([\s\S]*?)<\/Ad>/gi;

  for (let m: RegExpExecArray | null, i = 0; (m = adRe.exec(source)) !== null; i += 1) {
    const attrs = m[1] ?? '';
    const body = m[2] ?? '';
    const id = parseAttr(attrs, 'id') || `vast-ad-${i + 1}`;
    const title = extractTagValues(body, 'AdTitle')[0] ?? `Ad ${i + 1}`;
    const impressions = extractTagValues(body, 'Impression');

    const clickThroughUrl = extractTagValues(body, 'ClickThrough')[0] ?? null;
    const wrapperTagUri = /<Wrapper\b/i.test(body) ? (extractTagValues(body, 'VASTAdTagURI')[0] ?? null) : null;

    const linearMatch = /<Linear\b([^>]*)>([\s\S]*?)<\/Linear>/i.exec(body);
    if (!linearMatch && !wrapperTagUri) continue;
    const linearBody = linearMatch?.[2] ?? '';
    const durationSec = linearMatch
      ? (parseVastTimecodeSec(extractTagValues(linearBody, 'Duration')[0]) ?? (wrapperTagUri ? 0 : 15))
      : 0;
    const skippableAfterSec = parseVastTimecodeSec(linearMatch ? parseAttr(linearMatch[1] ?? '', 'skipoffset') : null, durationSec);

    const trackingEvents: Record<string, string[]> = {};
    const trackRe = /<Tracking\b([^>]*)>([\s\S]*?)<\/Tracking>/gi;
    for (let tm: RegExpExecArray | null; (tm = trackRe.exec(linearBody)) !== null; ) {
      const evName = parseAttr(tm[1] ?? '', 'event');
      const url = unwrapCdata(tm[2] ?? '');
      if (evName && url) (trackingEvents[evName] ??= []).push(url);
    }

    const mediaFiles: VastMediaFile[] = [];
    const mfRe = /<MediaFile\b([^>]*)>([\s\S]*?)<\/MediaFile>/gi;
    for (let mm: RegExpExecArray | null; (mm = mfRe.exec(linearBody)) !== null; ) {
      const mfAttrs = mm[1] ?? '';
      const url = unwrapCdata(mm[2] ?? '');
      if (!url) continue;
      mediaFiles.push({
        url,
        type: parseAttr(mfAttrs, 'type') || 'video/mp4',
        ...numAttr(mfAttrs, 'bitrate'),
        ...numAttr(mfAttrs, 'width'),
        ...numAttr(mfAttrs, 'height'),
      });
    }

    ads.push({
      id, title, durationSec, skippableAfterSec, impressions, trackingEvents, mediaFiles, clickThroughUrl,
      ...(wrapperTagUri !== null ? { wrapperTagUri } : {}),
    });
  }

  return buildVastResponse(version, ads);
};

/**
 * Merges a chain of parsed VAST `<Wrapper>` responses onto the terminal `<InLine>`
 * response, accumulating impression URLs and linear tracking beacons in chain order.
 */
export const mergeVastWrapperChain = (responses: ReadonlyArray<ParsedVastResponse>): ParsedVastResponse => {
  const terminal = responses[responses.length - 1];
  if (!terminal || responses.length === 1) return terminal ?? parseVastXml('');

  const wrappers = responses.slice(0, -1).flatMap((r) => r.ads);
  const sharedImp = wrappers.flatMap((a) => a.impressions);
  const addTracks = (src: VastParsedAd[], out: Record<string, string[]> = {}) => {
    for (const a of src) for (const [k, v] of Object.entries(a.trackingEvents)) (out[k] ??= []).push(...v);
    return out;
  };

  return buildVastResponse(
    terminal.version,
    terminal.ads.map((ad) => ({
      ...ad,
      impressions: [...sharedImp, ...ad.impressions],
      trackingEvents: addTracks([ad], addTracks(wrappers)),
    })),
  );
};
