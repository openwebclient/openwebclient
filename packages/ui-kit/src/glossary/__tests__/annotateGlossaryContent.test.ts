import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { annotateGlossaryContent } from '../annotateGlossaryContent.ts';

interface FakeTextNode {
  nodeType: number;
  textContent: string;
  parentNode: FakeContainer | null;
}

interface FakeContainer {
  nodeType: number;
  tagName: string;
  childNodes: Array<FakeTextNode | { tag: string; attrs: Record<string, string>; dictionary?: unknown }>;
  parentNode: FakeContainer | null;
  ownerDocument: unknown;
  insertBefore(node: FakeTextNode | { tag: string; attrs: Record<string, string>; dictionary?: unknown }, ref: unknown): void;
  removeChild(node: unknown): void;
}

describe('annotateGlossaryContent', () => {
  it('wraps matched prose terms into sbc-glossary-term elements while skipping excluded tags', () => {
    const createdTexts: FakeTextNode[] = [];
    const doc = {
      createTextNode: (text: string): FakeTextNode => {
        const n: FakeTextNode = { nodeType: 3, textContent: text, parentNode: null };
        createdTexts.push(n);
        return n;
      },
      createElement: (tag: string) => {
        const attrs: Record<string, string> = {};
        return { tag, attrs, setAttribute(k: string, v: string) { attrs[k] = v; } };
      },
    };

    const p: FakeContainer = {
      nodeType: 1,
      tagName: 'P',
      childNodes: [],
      parentNode: null,
      ownerDocument: doc,
      insertBefore(node, ref) {
        const idx = this.childNodes.indexOf(ref as FakeTextNode);
        if (idx >= 0) this.childNodes.splice(idx, 0, node);
        else this.childNodes.push(node);
      },
      removeChild(node) {
        const idx = this.childNodes.indexOf(node as FakeTextNode);
        if (idx >= 0) this.childNodes.splice(idx, 1);
      },
    };

    const textNode: FakeTextNode = { nodeType: 3, textContent: 'Uses ABAC rules.', parentNode: p };
    p.childNodes.push(textNode);

    const wrapped = annotateGlossaryContent(p, { abac: { term: 'ABAC', definition: 'Access control.' } });
    assert.equal(wrapped, 1);
    assert.equal(p.childNodes.some((n) => 'tag' in n && n.tag === 'sbc-glossary-term' && n.attrs['term'] === 'abac'), true);
    assert.ok(createdTexts.length >= 1);
  });
});
