const HTML_TAG_RE = /<[^>]+>/g;

/** Strips HTML/XML tags from `raw`, replacing each tag with `replacement` (default `''`). */
export const stripHtmlTags = (raw: string, replacement = ''): string =>
  raw.replace(HTML_TAG_RE, replacement);
