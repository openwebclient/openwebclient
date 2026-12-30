/** Accent colors used to render a theme-matched transparent radiant sun-crest favicon. */
export interface SunCrestFaviconColors {
  readonly id: string;
  readonly accent: string;
  readonly accentStrong: string;
}

interface FaviconLinkLike {
  setAttribute(name: string, value: string): void;
}

interface FaviconDocumentLike {
  querySelector?(selector: string): FaviconLinkLike | null;
}

const FLARE_PATH =
  'M 205.68 54.18 C 231.33 21.29, 291.07 6.45, 348.90 26.06 C 363.84 34.90, 360.33 42.09, 339.86 37.54 C 313.98 39.63, 293.51 43.28, 277.74 49.14 A 208 208 0 0 0 205.68 54.18 Z';

const ARC_PATHS = [
  'M 171.96 97.95 A 179 179 0 0 1 340.04 97.95',
  'M 414.05 171.96 A 179 179 0 0 1 414.05 340.04',
  'M 340.04 414.05 A 179 179 0 0 1 171.96 414.05',
  'M 97.95 340.04 A 179 179 0 0 1 97.95 171.96',
] as const;

const FLARE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

/** Builds the transparent radiant sun-crest SVG markup for a given theme accent pair. */
export const buildSunCrestSvg = (colors: SunCrestFaviconColors): string => {
  const safeId = colors.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'default';
  const gradId = `sun-grad-${safeId}`;
  const flares = FLARE_ANGLES.map(
    (angle) => `<path d="${FLARE_PATH}" transform="rotate(${angle} 256 256)" />`,
  ).join('');
  const arcs = ARC_PATHS.map(
    (d) =>
      `<path d="${d}" fill="none" stroke="url(#${gradId})" stroke-width="22" stroke-linecap="round" />`,
  ).join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">` +
    `<defs><linearGradient id="${gradId}" x1="15%" y1="10%" x2="85%" y2="90%">` +
    `<stop offset="0%" stop-color="${colors.accentStrong}" />` +
    `<stop offset="100%" stop-color="${colors.accent}" />` +
    `</linearGradient></defs>` +
    `<g fill="url(#${gradId})">${flares}${arcs}<circle cx="256" cy="256" r="143" /></g>` +
    `</svg>`
  );
};

/** Builds an inline SVG data URI for the transparent radiant sun-crest favicon. */
export const buildSunCrestDataUri = (colors: SunCrestFaviconColors): string =>
  `data:image/svg+xml,${encodeURIComponent(buildSunCrestSvg(colors))}`;

/** Updates the document's SVG `<link rel="icon">` to match the active theme colors. */
export const syncThemeFavicon = (
  colors: SunCrestFaviconColors,
  doc: FaviconDocumentLike | null = typeof document < 'u' ? document : null,
): string | null => {
  if (!doc) return null;

  const href = buildSunCrestDataUri(colors);
  const link = doc.querySelector?.('link[rel="icon"]') ?? null;
  if (!link) return null;

  link.setAttribute('type', 'image/svg+xml');
  link.setAttribute('href', href);
  return href;
};

/** Syncs the document favicon from a `@openwebclient/ui-tokens` theme palette. */
export const syncPresetFavicon = (
  id: string,
  palette: { readonly primary: string; readonly primaryHover?: string; readonly accent?: string },
): string | null =>
  syncThemeFavicon({
    id,
    accent: palette.primary,
    accentStrong: palette.primaryHover || palette.accent || palette.primary,
  });
