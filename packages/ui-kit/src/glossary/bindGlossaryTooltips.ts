import {
  normalizeGlossaryKey,
  type GlossaryAuditIssue,
  type GlossaryAuditReport,
  type GlossaryDictionary,
  type GlossaryEntry,
  type GlossaryQueryRootLike,
} from './types.ts';

let activeDictionary: GlossaryDictionary = Object.freeze({});
let activeIndex: Map<string, GlossaryEntry> = new Map();

function buildIndex(dict: GlossaryDictionary): Map<string, GlossaryEntry> {
  const index = new Map<string, GlossaryEntry>();
  for (const [key, entry] of Object.entries(dict)) {
    const normKey = normalizeGlossaryKey(key);
    const normTerm = normalizeGlossaryKey(entry.term);
    if (normKey) index.set(normKey, entry);
    if (normTerm && !index.has(normTerm)) index.set(normTerm, entry);
  }
  return index;
}

/** Registers the canonical single-source glossary dictionary used by `<sbc-glossary-term>` elements. */
export function registerGlossaryDictionary(dict: GlossaryDictionary): GlossaryDictionary {
  activeDictionary = Object.freeze({ ...dict });
  activeIndex = buildIndex(activeDictionary);
  return activeDictionary;
}

/** Returns the currently registered canonical glossary dictionary. */
export function getGlossaryDictionary(): GlossaryDictionary { return activeDictionary; }

/** Looks up a glossary entry by raw key or display term in `dict` (or the registered dictionary). */
export function lookupGlossaryEntry(termOrKey: string, dict?: GlossaryDictionary | null): GlossaryEntry | null {
  const key = normalizeGlossaryKey(termOrKey);
  if (!key) return null;
  return (dict ? buildIndex(dict) : activeIndex).get(key) ?? null;
}

/** Registers `dict` and binds all `<sbc-glossary-term>` and `[data-glossary-term]` nodes inside `root`. */
export function bindGlossaryTooltips(root: GlossaryQueryRootLike | null, dict: GlossaryDictionary): number {
  const registered = registerGlossaryDictionary(dict);
  if (!root || typeof root.querySelectorAll !== 'function') return 0;

  let bound = 0;
  for (const node of root.querySelectorAll('sbc-glossary-term, [data-glossary-term]')) {
    const rawKey = node.getAttribute('term') || node.getAttribute('data-glossary-term') || node.textContent || '';
    const entry = lookupGlossaryEntry(rawKey, registered);
    if ('dictionary' in node) node.dictionary = registered;
    if (entry && typeof node.setAttribute === 'function' && node.getAttribute('data-glossary-term') !== null) {
      node.setAttribute('title', `${entry.term}: ${entry.definition}`);
      node.setAttribute('aria-label', `${entry.term}: ${entry.definition}`);
    }
    bound += 1;
  }
  return bound;
}

/** Audits every `<sbc-glossary-term>` and `[data-glossary-term]` under `root` to guarantee 0 empty tooltips. */
export function auditGlossaryBindings(root: GlossaryQueryRootLike | null, dict?: GlossaryDictionary | null): GlossaryAuditReport {
  if (!root || typeof root.querySelectorAll !== 'function') {
    return Object.freeze({ total: 0, resolved: 0, issues: Object.freeze([]), passed: true });
  }

  const issues: GlossaryAuditIssue[] = [];
  let total = 0;
  let resolved = 0;

  for (const node of root.querySelectorAll('sbc-glossary-term, [data-glossary-term]')) {
    total += 1;
    const key = (node.getAttribute('term') || node.getAttribute('data-glossary-term') || '').trim();
    const label = (node.getAttribute('label') || node.textContent || key).trim();
    const entry = lookupGlossaryEntry(key, dict);

    if (!entry) issues.push(Object.freeze({ key, label, reason: 'missing' }));
    else if (!entry.definition.trim()) issues.push(Object.freeze({ key, label, reason: 'empty-definition' }));
    else resolved += 1;
  }

  return Object.freeze({ total, resolved, issues: Object.freeze(issues), passed: issues.length === 0 });
}
