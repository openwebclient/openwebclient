/** Normalizes any glossary term or lookup key (e.g. `"EME / CDM"` → `"eme-cdm"`). */
export function normalizeGlossaryKey(raw: string): string {
  return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
