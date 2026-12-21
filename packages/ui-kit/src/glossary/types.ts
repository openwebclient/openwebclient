/** Single canonical glossary entry synced across tooltips and inline term references (`RFC-005 §4.2`). */
export interface GlossaryEntry {
  readonly term: string;
  readonly definition: string;
  readonly category?: string;
  readonly formalExpansion?: string;
  readonly aliases?: readonly string[];
}

/** Immutable single-source dictionary mapping keys to glossary definitions. */
export type GlossaryDictionary = Readonly<Record<string, GlossaryEntry>>;

/** Options controlling automatic prose annotation and hover-intent timing in `bindGlossaryTooltips`. */
export interface GlossaryBindOptions {
  readonly autoAnnotate?: boolean;
  readonly maxOccurrencesPerTerm?: number;
  readonly hoverOpenDelayMs?: number;
  readonly hoverCloseDelayMs?: number;
  readonly excludeSelector?: string;
}

/** Single audit violation reported when a bound glossary term has a missing or empty definition. */
export interface GlossaryAuditIssue { readonly key: string; readonly label: string; readonly reason: 'missing' | 'empty-definition' }

/** Aggregate audit result produced by `auditGlossaryBindings`. */
export interface GlossaryAuditReport { readonly total: number; readonly resolved: number; readonly issues: ReadonlyArray<GlossaryAuditIssue>; readonly passed: boolean }

/** Minimal DOM container contract accepted by `bindGlossaryTooltips` and `auditGlossaryBindings`. */
export interface GlossaryQueryRootLike {
  querySelectorAll(selector: string): Iterable<{
    getAttribute(name: string): string | null;
    setAttribute?(name: string, value: string): void;
    textContent?: string | null;
    dictionary?: GlossaryDictionary | null;
    hoverOpenDelayMs?: number;
    hoverCloseDelayMs?: number;
  }>;
  readonly childNodes?: Iterable<unknown>;
}

/** Normalizes any glossary term or lookup key (e.g. `"EME / CDM"` → `"eme-cdm"`). */
export function normalizeGlossaryKey(raw: string): string {
  return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
