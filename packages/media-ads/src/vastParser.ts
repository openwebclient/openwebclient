import type { AdPod } from './adBreakManager.ts';
import type { ParsedVastResponse, VastMediaFile, VastParsedAd } from './types.ts';

export type { ParsedVastResponse, VastMediaFile, VastParsedAd } from './types.ts';

export const unwrapCdata = (raw: string): string => raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();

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

const matchTags = (xml: string, tag: string): IterableIterator<RegExpMatchArray> =>
  xml.matchAll(new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>`, 'gi'));

const extractTagValues = (xml: string, tagName: string): string[] =>
  [...matchTags(xml, tagName)].map((m) => unwrapCdata(m[2] ?? '')).filter(Boolean);

export const parseXmlAttr = (attrBlock: string, name: string): string | null =>
  new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(attrBlock)?.[1] ?? null;

const numAttr = (attrs: string, key: string): Record<string, number> => {
  const n = Number(parseXmlAttr(attrs, key));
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
  let i = 0;

  for (const [, attrs = '', body = ''] of matchTags(source, 'Ad')) {
    const idx = ++i;
    const id = parseXmlAttr(attrs, 'id') || `vast-ad-${idx}`;
    const title = extractTagValues(body, 'AdTitle')[0] ?? `Ad ${idx}`;
    const impressions = extractTagValues(body, 'Impression');

    const clickThroughUrl = extractTagValues(body, 'ClickThrough')[0] ?? null;
    const wrapperTagUri = /<Wrapper\b/i.test(body) ? (extractTagValues(body, 'VASTAdTagURI')[0] ?? null) : null;

    const linearMatch = /<Linear\b([^>]*)>([\s\S]*?)<\/Linear>/i.exec(body);
    if (!linearMatch && !wrapperTagUri) continue;
    const linearBody = linearMatch?.[2] ?? '';
    const durationSec = linearMatch
      ? (parseVastTimecodeSec(extractTagValues(linearBody, 'Duration')[0]) ?? (wrapperTagUri ? 0 : 15))
      : 0;
    const skippableAfterSec = parseVastTimecodeSec(linearMatch ? parseXmlAttr(linearMatch[1] ?? '', 'skipoffset') : null, durationSec);

    const trackingEvents: Record<string, string[]> = {};
    for (const [, tAttrs = '', tBody = ''] of matchTags(linearBody, 'Tracking')) {
      const evName = parseXmlAttr(tAttrs, 'event');
      const url = unwrapCdata(tBody);
      if (evName && url) (trackingEvents[evName] ??= []).push(url);
    }

    const mediaFiles: VastMediaFile[] = [];
    for (const [, mfAttrs = '', mfBody = ''] of matchTags(linearBody, 'MediaFile')) {
      const url = unwrapCdata(mfBody);
      if (!url) continue;
      mediaFiles.push({
        url,
        type: parseXmlAttr(mfAttrs, 'type') || 'video/mp4',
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
  const terminal = responses.at(-1);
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
