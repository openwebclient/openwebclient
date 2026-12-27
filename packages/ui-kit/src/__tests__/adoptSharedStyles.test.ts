import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  adoptSharedStyles,
  clearSharedStyleCache,
  getSharedStyleCacheSize,
} from '../adoptSharedStyles.ts';

interface FakeStyleElement {
  tagName: string;
  textContent: string;
  attrs: Map<string, string>;
  setAttribute(name: string, value: string): void;
  getAttribute(name: string): string | null;
}

function isFakeStyleElement(node: unknown): node is FakeStyleElement {
  return (
    typeof node === 'object' &&
    node !== null &&
    'tagName' in node &&
    'getAttribute' in node &&
    'textContent' in node
  );
}

function createFakeDoc(created: FakeStyleElement[]) {
  return {
    createElement(tag: string): FakeStyleElement {
      const attrs = new Map<string, string>();
      const el: FakeStyleElement = {
        tagName: tag.toUpperCase(),
        textContent: '',
        attrs,
        setAttribute: (name, value) => {
          attrs.set(name, value);
        },
        getAttribute: (name) => attrs.get(name) ?? null,
      };
      created.push(el);
      return el;
    },
  };
}

describe('adoptSharedStyles', () => {
  const originalSheet = Reflect.get(globalThis, 'CSSStyleSheet');

  afterEach(() => {
    clearSharedStyleCache();
    if (originalSheet === undefined) {
      Reflect.deleteProperty(globalThis, 'CSSStyleSheet');
    } else {
      Reflect.set(globalThis, 'CSSStyleSheet', originalSheet);
    }
  });

  it('caches one constructable CSSStyleSheet per key across multiple roots and stays idempotent', () => {
    let constructions = 0;
    const synced: string[] = [];
    class FakeCSSStyleSheet {
      cssText = '';
      constructor() {
        constructions += 1;
      }
      replaceSync(css: string): void {
        this.cssText = css;
        synced.push(css);
      }
    }
    Reflect.set(globalThis, 'CSSStyleSheet', FakeCSSStyleSheet);

    const existingSheet = new FakeCSSStyleSheet();
    const root1: { adoptedStyleSheets: CSSStyleSheet[] } = { adoptedStyleSheets: [] };
    Reflect.set(root1, 'adoptedStyleSheets', [existingSheet]);
    const root2: { adoptedStyleSheets: CSSStyleSheet[] } = { adoptedStyleSheets: [] };

    assert.equal(adoptSharedStyles(root1, 'btn', '.btn{color:red}'), true);
    assert.equal(adoptSharedStyles(root2, 'btn', '.btn{color:red}'), true);
    assert.equal(adoptSharedStyles(root1, 'btn', '.btn{color:red}'), true);
    assert.equal(adoptSharedStyles(root2, 'card', '.card{display:grid}'), true);

    assert.equal(constructions, 3); // 1 pre-existing + 'btn' + 'card'
    assert.deepEqual(synced, ['.btn{color:red}', '.card{display:grid}']);
    assert.equal(getSharedStyleCacheSize(), 2);

    assert.equal(root1.adoptedStyleSheets.length, 2);
    assert.equal(Reflect.get(root1.adoptedStyleSheets, 0), existingSheet);
    assert.equal(root2.adoptedStyleSheets.length, 2);
    assert.equal(root1.adoptedStyleSheets[1], root2.adoptedStyleSheets[0]);
  });

  it('supports explicit SheetCtor injection and falls back cleanly if constructor throws', () => {
    class InjectedSheet {
      css = '';
      replaceSync(css: string): void {
        this.css = css;
      }
    }
    class BrokenSheet {
      replaceSync(): void {
        throw new Error('constructable stylesheets blocked');
      }
    }

    const rootA: { adoptedStyleSheets: CSSStyleSheet[] } = { adoptedStyleSheets: [] };
    const ok = Reflect.apply(adoptSharedStyles, undefined, [rootA, 'injected', ':host{}', InjectedSheet]);
    assert.equal(ok, true);
    assert.equal(rootA.adoptedStyleSheets.length, 1);
    assert.equal(getSharedStyleCacheSize(), 1);

    const created: FakeStyleElement[] = [];
    const appended: FakeStyleElement[] = [];
    const emptySheets: CSSStyleSheet[] = [];
    const rootB = {
      adoptedStyleSheets: emptySheets,
      ownerDocument: createFakeDoc(created),
      appendChild: (node: unknown) => {
        if (isFakeStyleElement(node)) appended.push(node);
      },
    };
    const fallbackResult = Reflect.apply(adoptSharedStyles, undefined, [
      rootB,
      'broken',
      '.broken{}',
      BrokenSheet,
    ]);
    assert.equal(fallbackResult, false);
    assert.equal(appended.length, 1);
    assert.equal(appended[0]?.getAttribute('data-shared-key'), 'broken');
    assert.equal(appended[0]?.textContent, '.broken{}');
  });

  it('falls back to idempotent <style data-shared-key> when adoptedStyleSheets or CSSStyleSheet is unavailable', () => {
    Reflect.deleteProperty(globalThis, 'CSSStyleSheet');
    const created: FakeStyleElement[] = [];
    const doc = createFakeDoc(created);

    // 1. Minimal mock root without querySelectorAll/childNodes
    const minimalNodes: unknown[] = [];
    const minimalRoot = {
      ownerDocument: doc,
      appendChild: (node: unknown) => {
        minimalNodes.push(node);
      },
    };

    assert.equal(Reflect.apply(adoptSharedStyles, undefined, [minimalRoot, 'chip', '.chip{}']), false);
    assert.equal(Reflect.apply(adoptSharedStyles, undefined, [minimalRoot, 'chip', '.chip{}']), false);
    assert.equal(Reflect.apply(adoptSharedStyles, undefined, [minimalRoot, 'badge', '.badge{}']), false);
    assert.equal(minimalNodes.length, 2);
    assert.equal(getSharedStyleCacheSize(), 0);

    // 2. DOM mock with querySelectorAll
    const domNodes: FakeStyleElement[] = [];
    const qsaRoot = {
      ownerDocument: doc,
      querySelectorAll: (selector: string) =>
        selector === 'style[data-shared-key]' ? domNodes : [],
      appendChild: (node: unknown) => {
        if (isFakeStyleElement(node)) domNodes.push(node);
      },
    };

    assert.equal(Reflect.apply(adoptSharedStyles, undefined, [qsaRoot, 'nav', '.nav{}']), false);
    assert.equal(Reflect.apply(adoptSharedStyles, undefined, [qsaRoot, 'nav', '.nav{}']), false);
    assert.equal(domNodes.length, 1);
    assert.equal(domNodes[0]?.getAttribute('data-shared-key'), 'nav');
    assert.equal(domNodes[0]?.textContent, '.nav{}');

    // 3. DOM mock with childNodes
    const childNodes: FakeStyleElement[] = [];
    const childRoot = {
      ownerDocument: doc,
      childNodes,
      appendChild: (node: unknown) => {
        if (isFakeStyleElement(node)) childNodes.push(node);
      },
    };

    assert.equal(Reflect.apply(adoptSharedStyles, undefined, [childRoot, 'row', '.row{}']), false);
    assert.equal(Reflect.apply(adoptSharedStyles, undefined, [childRoot, 'row', '.row{}']), false);
    assert.equal(childNodes.length, 1);
  });

  it('clears the shared stylesheet cache cleanly and handles non-object roots safely', () => {
    class MockSheet {
      replaceSync(): void {}
    }
    const root: { adoptedStyleSheets: CSSStyleSheet[] } = { adoptedStyleSheets: [] };
    Reflect.apply(adoptSharedStyles, undefined, [root, 'modal', '.modal{}', MockSheet]);
    assert.equal(getSharedStyleCacheSize(), 1);
    clearSharedStyleCache();
    assert.equal(getSharedStyleCacheSize(), 0);
    assert.equal(Reflect.apply(adoptSharedStyles, undefined, [null, 'modal', '.modal{}']), false);
  });
});
