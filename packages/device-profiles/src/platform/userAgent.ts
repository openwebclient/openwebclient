/** Reads the host browser User-Agent string safely across SSR and worker runtimes. */
export const readNavigatorUserAgent = (): string =>
  (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '');
