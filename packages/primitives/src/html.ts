/** Escapes HTML special characters (`&`, `<`, `>`, `"`, `'`) for safe template interpolation. */
export const escapeHtml = (value: unknown): string => {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/** Escapes HTML attribute characters (`&`, `"`, `<`, `>`) cleanly without forcing apostrophe entities. */
export const escapeHtmlAttr = (value: unknown): string => {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
};
