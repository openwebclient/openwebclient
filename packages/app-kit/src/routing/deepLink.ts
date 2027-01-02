import { resolveAppRoute } from './resolveRoute.ts';
import type { AppRouteMatch, AppRouteMeta } from './types.ts';

/** Sanitized deep-link query parameters extracted from an incoming URL or route. */
export interface DeepLinkQueryParams {
  /** Requested playback start time in seconds (`>= 0`), or `null` if absent/invalid. */
  readonly startTimeSec: number | null;
  /** Requested 1-based reader page number (`>= 1`), or `null` if absent/invalid. */
  readonly readerPage: number | null;
  /** Sanitized search query string (`''` when absent/empty). */
  readonly searchQuery: string;
  /** Sanitized theme override (`'light' | 'dark'` or preset ID), or `null`. */
  readonly theme: string | null;
  /** Sanitized device target ID override, or `null`. */
  readonly target: string | null;
  /** Sanitized backend flavor override, or `null`. */
  readonly backend: string | null;
}

/** Result of restoring a cold or in-app deep link across `basePath`, params, and query. */
export interface RestoredDeepLink<TRoute extends AppRouteMeta = AppRouteMeta> extends AppRouteMatch<TRoute> {
  readonly appPath: string;
  readonly fullPath: string;
  readonly query: DeepLinkQueryParams;
}

const MAX_SEEK_SEC = 604_800; // 7 days
const MAX_READER_PAGE = 100_000;
const UNSAFE_TOKEN_CHARS_RE = /[\u0000-\u001f\u007f<>]/g;

const extractSearchString = (rawUrlOrSearch: string): string => {
  const trimmed = rawUrlOrSearch.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('?')) return trimmed.slice(1);

  const qIdx = trimmed.indexOf('?');
  if (qIdx === -1) return '';
  const afterQ = trimmed.slice(qIdx + 1);
  const hashIdx = afterQ.indexOf('#');
  return hashIdx === -1 ? afterQ : afterQ.slice(0, hashIdx);
};

const sanitizeToken = (raw: string | null, maxLen = 64): string | null => {
  if (!raw) return null;
  const cleaned = raw.replace(UNSAFE_TOKEN_CHARS_RE, '').trim();
  return cleaned.length > 0 && cleaned.length <= maxLen ? cleaned : null;
};

/** Strips a configured `basePath` from `rawPath` while preserving query string and hash. */
export const stripBasePath = (rawPath: string, basePath?: string): string => {
  const trimmed = rawPath.trim() || '/';
  const normalizedBase = (basePath ?? '').trim().replace(/\/+$/, '');
  if (!normalizedBase || normalizedBase === '/') {
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }
  const canonicalBase = normalizedBase.startsWith('/') ? normalizedBase : `/${normalizedBase}`;
  const pathOnly = trimmed.split('?')[0]?.split('#')[0] ?? trimmed;
  const suffix = trimmed.slice(pathOnly.length);

  if (pathOnly === canonicalBase) return `/${suffix}`;
  if (pathOnly.startsWith(`${canonicalBase}/`)) {
    const rest = pathOnly.slice(canonicalBase.length);
    return `${rest || '/'}${suffix}`;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

/** Parses and clamps `?t=<seconds>` for `/player/:id?t=120` and `/watch/:id?t=120`. */
export const parsePlaybackStartTimeSec = (rawUrlOrSearch: string): number | null => {
  const search = extractSearchString(rawUrlOrSearch);
  if (!search) return null;

  const raw = new URLSearchParams(search).get('t');
  if (raw === null || raw.trim() === '') return null;

  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.min(MAX_SEEK_SEC, Math.floor(num));
};

/** Parses and clamps `?page=<1-based-int>` for `/reader/:chapterId?page=3`. */
export const parseReaderPageNumber = (rawUrlOrSearch: string): number | null => {
  const search = extractSearchString(rawUrlOrSearch);
  if (!search) return null;

  const raw = new URLSearchParams(search).get('page');
  if (raw === null || raw.trim() === '') return null;

  const num = Number(raw);
  if (!Number.isFinite(num) || num < 1) return null;
  return Math.min(MAX_READER_PAGE, Math.floor(num));
};

/** Parses and sanitizes `?q=<query>` for `/search?q=...`. */
export const parseSearchQueryParam = (rawUrlOrSearch: string): string => {
  const search = extractSearchString(rawUrlOrSearch);
  if (!search) return '';
  const raw = new URLSearchParams(search).get('q');
  return sanitizeToken(raw, 256) ?? '';
};

/** Extracts and sanitizes all supported deep-link query parameters without throwing. */
export const sanitizeDeepLinkQuery = (rawUrlOrSearch: string): DeepLinkQueryParams => {
  const search = extractSearchString(rawUrlOrSearch);
  const params = search ? new URLSearchParams(search) : null;
  return Object.freeze({
    startTimeSec: parsePlaybackStartTimeSec(rawUrlOrSearch),
    readerPage: parseReaderPageNumber(rawUrlOrSearch),
    searchQuery: parseSearchQueryParam(rawUrlOrSearch),
    theme: sanitizeToken(params?.get('theme') ?? null, 64),
    target: sanitizeToken(params?.get('target') ?? null, 64),
    backend: sanitizeToken(params?.get('backend') ?? null, 64),
  });
};

/** Restores a deep link across `basePath`, route parameters, and sanitized query parameters. */
export const restoreDeepLink = <TRoute extends AppRouteMeta>(
  routes: ReadonlyArray<TRoute>,
  rawUrlOrPath: string,
  options: { readonly basePath?: string; readonly fallbackRoute?: TRoute } = {},
): RestoredDeepLink<TRoute> => {
  const stripped = stripBasePath(rawUrlOrPath, options.basePath);
  const appPath = stripped.split('?')[0]?.split('#')[0] || '/';
  const { matched, params } = resolveAppRoute(routes, appPath, options.fallbackRoute);
  const query = sanitizeDeepLinkQuery(stripped);

  return {
    appPath,
    fullPath: stripped,
    matched,
    params,
    query,
  };
};
