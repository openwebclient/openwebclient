import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSeoMetadataManager } from '#core/web/seoMetadataManager';

function readProp(value: unknown, key: string): unknown {
  return value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
}

describe('createSeoMetadataManager', () => {
  it('should apply SEO meta tags to document head and render XSS-safe SSR head HTML including JSON-LD', () => {
    interface FakeSeoElement {
      tag: string;
      attrs: Record<string, string>;
      textContent: string | null;
      setAttribute(k: string, v: string): void;
    }

    const nodes = new Map<string, FakeSeoElement>();
    const created: FakeSeoElement[] = [];
    const fakeDoc = {
      title: '',
      createElement: (tag: string): FakeSeoElement => ({
        tag,
        attrs: {},
        textContent: null,
        setAttribute(k: string, v: string) { this.attrs[k] = v; },
      }),
      head: {
        querySelector: (sel: string): FakeSeoElement | null => nodes.get(sel) ?? null,
        appendChild: (node: FakeSeoElement) => {
          created.push(node);
          const rel = readProp(node.attrs, 'rel');
          const name = readProp(node.attrs, 'name');
          const property = readProp(node.attrs, 'property');
          const key = rel
            ? `link[rel="${String(rel)}"]`
            : `meta[${name ? 'name' : 'property'}="${String(name || property)}"]`;
          nodes.set(key, node);
        },
      },
    };

    const seo = createSeoMetadataManager({ siteName: 'OpenClient Media', doc: fakeDoc });
    assert.equal(seo.getCurrent(), null);

    const applied = seo.apply({
      title: 'Cosmos',
      description: 'Space documentary',
      canonicalUrl: 'https://openclient.example/cosmos',
      imageUrl: 'https://openclient.example/cosmos.jpg',
      ogType: 'video.tv_show',
    });
    assert.equal(applied.title, 'Cosmos · OpenClient Media');
    assert.equal(fakeDoc.title, 'Cosmos · OpenClient Media');
    assert.equal(seo.getCurrent()?.title, 'Cosmos · OpenClient Media');
    assert.ok(created.some((el) => el.attrs['rel'] === 'canonical'));

    const ssrHtml = seo.renderHeadHtml({
      title: 'Episode 1',
      description: 'Action & Adventure',
      canonicalUrl: 'https://openclient.example/ep-1',
      imageUrl: 'https://openclient.example/ep-1.jpg',
      jsonLd: { '@type': 'VideoObject', name: 'Ep </script> 1' },
    });
    assert.ok(ssrHtml.includes('<title>Episode 1 · OpenClient Media</title>'));
    assert.ok(ssrHtml.includes('application/ld+json'));
    assert.equal(ssrHtml.includes('</script> 1'), false);
  });
});
