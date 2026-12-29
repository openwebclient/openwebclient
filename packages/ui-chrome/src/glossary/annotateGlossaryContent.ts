import { normalizeGlossaryKey } from './normalizeGlossaryKey.ts';
import type { GlossaryBindOptions, GlossaryDictionary } from './types.ts';

const DEFAULT_EXCLUDE = 'script,style,noscript,template,svg,canvas,code,pre,kbd,samp,a,button,input,select,textarea,label,option,summary,h1,h2,h3,nav,header,sbc-glossary-term,sbc-glossary-panel,sbc-guided-tour,sbc-layout-inspector,sbc-persona-lens,sbc-theme-toggle,.glossary-panel,.sbc-glossary-panel,[data-glossary-skip],[contenteditable="true"]';
const EXCLUDED_TAGS = new Set(DEFAULT_EXCLUDE.split(',').filter((sel) => /^[a-z0-9-]+$/i.test(sel)).map((sel) => sel.toUpperCase()));

interface PhraseRule { readonly phrase: string; readonly lower: string; readonly key: string; readonly exactCase: boolean }
interface DomNodeLike {
  readonly nodeType: number;
  readonly tagName?: string;
  readonly textContent: string | null;
  readonly childNodes?: Iterable<unknown>;
  readonly parentNode: DomNodeLike | null;
  readonly ownerDocument?: DomDocumentLike | null;
  matches?(selector: string): boolean;
  getAttribute?(name: string): string | null;
  insertBefore?(node: unknown, ref: unknown): unknown;
  removeChild?(node: unknown): unknown;
}
interface DomDocumentLike {
  createTextNode(text: string): unknown;
  createElement(tag: string): { setAttribute(name: string, value: string): void; dictionary?: GlossaryDictionary | null; hoverOpenDelayMs?: number; hoverCloseDelayMs?: number };
}

const isBoundaryChar = (ch: string | undefined): boolean => !ch || !/[A-Za-z0-9-]/.test(ch);

const buildPhraseRules = (dict: GlossaryDictionary): PhraseRule[] => {
  const seen = new Set<string>();
  const rules: PhraseRule[] = [];

  for (const [rawKey, entry] of Object.entries(dict)) {
    const key = normalizeGlossaryKey(rawKey) || normalizeGlossaryKey(entry.term);
    if (!key) continue;

    for (const candidate of [entry.term, ...(entry.aliases ?? [])]) {
      const phrase = String(candidate || '').trim();
      if (!phrase || seen.has(phrase)) continue;

      seen.add(phrase);
      rules.push({ phrase, lower: phrase.toLowerCase(), key, exactCase: phrase.length <= 4 && phrase === phrase.toUpperCase() && /[A-Z]/.test(phrase) });
    }
  }
  return rules.sort((a, b) => b.phrase.length - a.phrase.length);
};

const isDomNodeLike = (value: unknown): value is DomNodeLike => {
  return typeof value === 'object' && value !== null && 'nodeType' in value && 'parentNode' in value;
};

const isDomDocumentLike = (value: unknown): value is DomDocumentLike => {
  return (
    typeof value === 'object' &&
    value !== null &&
    'createElement' in value &&
    typeof Reflect.get(value, 'createElement') === 'function' &&
    'createTextNode' in value &&
    typeof Reflect.get(value, 'createTextNode') === 'function'
  );
};

const isExcludedElement = (el: DomNodeLike, selector: string): boolean => {
  if (typeof el.matches === 'function') {
    try {
      if (el.matches(selector)) return true;
    } catch (err) {
      if (!err) return false;
    }
  }
  return Boolean(
    (el.tagName && EXCLUDED_TAGS.has(el.tagName.toUpperCase()))
    || (el.getAttribute?.('data-glossary-skip') !== null && el.getAttribute?.('data-glossary-skip') !== undefined)
    || el.getAttribute?.('contenteditable') === 'true',
  );
};

const collectTextNodes = (root: DomNodeLike, selector: string, out: DomNodeLike[]): void => {
  if (!root.childNodes) return;
  for (const child of Array.from(root.childNodes)) {
    if (!isDomNodeLike(child)) continue;
    if (child.nodeType === 3) { if (child.textContent?.trim()) out.push(child); }
    else if (child.nodeType === 1 && !isExcludedElement(child, selector)) collectTextNodes(child, selector, out);
  }
};

/** Walks prose text nodes under `root` and idempotently wraps dictionary terms in `<sbc-glossary-term>`. */
export const annotateGlossaryContent = (root: unknown, dict: GlossaryDictionary, options: GlossaryBindOptions = {}): number => {
  if (!isDomNodeLike(root) || !root.childNodes) return 0;
  const doc: unknown = root.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
  if (!isDomDocumentLike(doc)) return 0;

  const rules = buildPhraseRules(dict);
  if (!rules.length) return 0;

  const selector = options.excludeSelector ? `${DEFAULT_EXCLUDE},${options.excludeSelector}` : DEFAULT_EXCLUDE;
  const maxPerTerm = options.maxOccurrencesPerTerm ?? Number.POSITIVE_INFINITY;
  const counts = new Map<string, number>();
  const textNodes: DomNodeLike[] = [];
  collectTextNodes(root, selector, textNodes);

  let wrapped = 0;
  for (const textNode of textNodes) {
    const parent = textNode.parentNode;
    const text = textNode.textContent ?? '';
    if (!parent?.insertBefore || !parent.removeChild) continue;

    const lower = text.toLowerCase();
    const parts: Array<string | { key: string; label: string }> = [];
    let cursor = 0;
    let index = 0;

    while (index < text.length) {
      let matched: PhraseRule | null = null;
      if (isBoundaryChar(text[index - 1])) {
        for (const rule of rules) {
          if ((counts.get(rule.key) ?? 0) >= maxPerTerm) continue;
          const end = index + rule.phrase.length;
          if (end <= text.length && isBoundaryChar(text[end]) && (rule.exactCase ? text.startsWith(rule.phrase, index) : lower.startsWith(rule.lower, index))) {
            matched = rule;
            break;
          }
        }
      }
      if (matched) {
        if (index > cursor) parts.push(text.slice(cursor, index));
        parts.push({ key: matched.key, label: text.slice(index, index + matched.phrase.length) });
        counts.set(matched.key, (counts.get(matched.key) ?? 0) + 1);
        index += matched.phrase.length;
        cursor = index;
      } else index += 1;
    }

    if (!parts.length) continue;
    if (cursor < text.length) parts.push(text.slice(cursor));

    for (const part of parts) {
      if (typeof part === 'string') { parent.insertBefore(doc.createTextNode(part), textNode); continue; }
      const el = doc.createElement('sbc-glossary-term');
      el.setAttribute('term', part.key); el.setAttribute('label', part.label); el.dictionary = dict;

      if (options.hoverOpenDelayMs !== undefined) el.hoverOpenDelayMs = options.hoverOpenDelayMs;
      if (options.hoverCloseDelayMs !== undefined) el.hoverCloseDelayMs = options.hoverCloseDelayMs;
      parent.insertBefore(el, textNode);
      wrapped += 1;
    }
    parent.removeChild(textNode);
  }
  return wrapped;
};
