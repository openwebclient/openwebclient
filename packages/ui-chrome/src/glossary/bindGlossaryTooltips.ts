import { annotateGlossaryContent } from './annotateGlossaryContent.ts';
import { normalizeGlossaryKey } from './normalizeGlossaryKey.ts';
import type {
  GlossaryAuditIssue,
  GlossaryAuditReport,
  GlossaryBindOptions,
  GlossaryDictionary,
  GlossaryEntry,
  GlossaryQueryRootLike,
} from './types.ts';

let activeDictionary: GlossaryDictionary = Object.freeze({});
let activeIndex: Map<string, GlossaryEntry> = new Map();

const buildIndex = (dict: GlossaryDictionary): Map<string, GlossaryEntry> => {
  const index = new Map<string, GlossaryEntry>();
  for (const [key, entry] of Object.entries(dict)) {
    const normKey = normalizeGlossaryKey(key);
    const normTerm = normalizeGlossaryKey(entry.term);
    if (normKey) index.set(normKey, entry);
    if (normTerm && !index.has(normTerm)) index.set(normTerm, entry);
    for (const alias of entry.aliases ?? []) {
      const normAlias = normalizeGlossaryKey(alias);
      if (normAlias && !index.has(normAlias)) index.set(normAlias, entry);
    }
  }
  return index;
};

/** Registers the canonical single-source glossary dictionary used by `<sbc-glossary-term>` elements. */
export const registerGlossaryDictionary = (dict: GlossaryDictionary): GlossaryDictionary => {
  activeDictionary = Object.freeze({ ...dict });
  activeIndex = buildIndex(activeDictionary);
  return activeDictionary;
};

/** Returns the currently registered canonical glossary dictionary. */
export const getGlossaryDictionary = (): GlossaryDictionary => { return activeDictionary; };

/** Looks up a glossary entry by raw key, display term, or alias in `dict` (or the registered dictionary). */
export const lookupGlossaryEntry = (termOrKey: string, dict?: GlossaryDictionary | null): GlossaryEntry | null => {
  const key = normalizeGlossaryKey(termOrKey);
  if (!key) return null;
  return (dict ? buildIndex(dict) : activeIndex).get(key) ?? null;
};

const syncGlossaryPanels = (root: GlossaryQueryRootLike, dict: GlossaryDictionary): void => {
  const seen = new Set<unknown>();
  const syncIn = (target: GlossaryQueryRootLike | null | undefined): void => {
    if (!target || typeof target.querySelectorAll !== 'function') return;
    for (const panel of target.querySelectorAll('sbc-glossary-panel')) {
      if (seen.has(panel)) continue;
      seen.add(panel);
      if ('dictionary' in panel) panel.dictionary = dict;
    }
  };
  syncIn(root);
  if (typeof document !== 'undefined' && !Object.is(root, document)) syncIn(document);
};

/** Registers `dict`, syncs `<sbc-glossary-panel>`, auto-annotates prose (unless disabled), and binds tooltip nodes. */
export const bindGlossaryTooltips = (
  root: GlossaryQueryRootLike | null,
  dict: GlossaryDictionary,
  options: GlossaryBindOptions = {},
): number => {
  const registered = registerGlossaryDictionary(dict);
  if (!root || typeof root.querySelectorAll !== 'function') return 0;

  syncGlossaryPanels(root, registered);
  if (options.autoAnnotate !== false) annotateGlossaryContent(root, registered, options);

  let bound = 0;
  for (const node of root.querySelectorAll('sbc-glossary-term, [data-glossary-term]')) {
    const rawKey = node.getAttribute('term') || node.getAttribute('data-glossary-term') || node.textContent || '';
    const entry = lookupGlossaryEntry(rawKey, registered);
    if ('dictionary' in node) node.dictionary = registered;

    if (options.hoverOpenDelayMs !== undefined && 'hoverOpenDelayMs' in node) node.hoverOpenDelayMs = options.hoverOpenDelayMs;
    if (options.hoverCloseDelayMs !== undefined && 'hoverCloseDelayMs' in node) node.hoverCloseDelayMs = options.hoverCloseDelayMs;
    if (entry && typeof node.setAttribute === 'function' && node.getAttribute('data-glossary-term') !== null) {
      node.setAttribute('title', `${entry.term}: ${entry.definition}`);
      node.setAttribute('aria-label', `${entry.term}: ${entry.definition}`);
    }
    bound += 1;
  }
  return bound;
};

/** Audits every `<sbc-glossary-term>` and `[data-glossary-term]` under `root` to guarantee 0 empty tooltips. */
export const auditGlossaryBindings = (root: GlossaryQueryRootLike | null, dict?: GlossaryDictionary | null): GlossaryAuditReport => {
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
};
