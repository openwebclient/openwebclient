/** Stateless case-insensitive matcher for absolute `http://` or `https://` URLs. */
export const HTTP_URL_SCHEME_RE = /^https?:\/\//i;

/** Returns `true` when `value` begins with `http://` or `https://` (case-insensitive). */
export const isHttpUrl = (value: string): boolean => HTTP_URL_SCHEME_RE.test(value);

/** Strips a leading `http://` or `https://` scheme prefix from `value`. */
export const stripHttpUrlScheme = (value: string): string => value.replace(HTTP_URL_SCHEME_RE, '');
