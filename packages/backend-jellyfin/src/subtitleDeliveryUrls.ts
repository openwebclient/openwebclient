export const IMAGE_SUBTITLE_CODECS = new Set([
  'pgssub',
  'dvdsub',
  'dvbsub',
  'hdmv_pgs_subtitle',
  'dvd_subtitle',
  'xsub',
]);

/** Returns true when `codec` is a bitmap/image subtitle format requiring server burn-in. */
export const isImageSubtitleCodec = (codec?: string): boolean =>
  IMAGE_SUBTITLE_CODECS.has(String(codec || '').toLowerCase());

/** Normalizes a relative or absolute Jellyfin URL against `origin`. */
export const buildAbsoluteUrl = (origin: string, maybeRelative: string): string => {
  if (/^https?:\/\//i.test(maybeRelative)) return maybeRelative;
  return `${origin}${maybeRelative.startsWith('/') ? '' : '/'}${maybeRelative}`;
};

/** Appends `api_key` query param when `accessToken` is present and not already attached. */
export const appendApiKey = (url: string, accessToken?: string | null): string => {
  if (!accessToken || /[?&]api_key=/i.test(url)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(accessToken)}`;
};

/** Builds ordered `.vtt -> .ass/.srt` fallback URLs (with `api_key`) for a Jellyfin text subtitle stream. */
export const buildJellyfinSubtitleFallbackUrls = (
  origin: string,
  itemId: string,
  mediaSourceId: string,
  stream: { readonly Codec?: string; readonly Index?: number; readonly DeliveryUrl?: string },
  accessToken?: string | null,
): ReadonlyArray<string> => {
  const codec = String(stream.Codec || '').toLowerCase();
  if (!codec || IMAGE_SUBTITLE_CODECS.has(codec)) return [];

  const idx = String(stream.Index ?? 0);
  const base = `${origin}/Videos/${encodeURIComponent(itemId)}/${encodeURIComponent(mediaSourceId)}/Subtitles/${idx}`;
  const vttUrl = appendApiKey(`${base}/0/Stream.vtt`, accessToken);
  const rawExt = codec === 'ass' || codec === 'ssa' ? codec : 'srt';
  const rawCopyUrl = appendApiKey(`${base}/Stream.${rawExt}`, accessToken);
  const deliveryUrl = stream.DeliveryUrl
    ? appendApiKey(buildAbsoluteUrl(origin, stream.DeliveryUrl), accessToken)
    : null;

  return Array.from(new Set([vttUrl, rawCopyUrl, ...(deliveryUrl ? [deliveryUrl] : [])]));
};
