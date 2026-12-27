import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  renderSsrDocument,
  serializeInitialStateSafe,
} from '#core/web/ssrRenderer';

describe('ssrRenderer', () => {
  it('should normalize basePath, map VideoObject/TVSeries JSON-LD types, and escape script-breaking characters', () => {
    const safe = serializeInitialStateSafe({ html: '</script>&\u2028\u2029' });
    assert.equal(safe.includes('</script>'), false);
    assert.ok(safe.includes('\\u003c'));

    const tvDoc = renderSsrDocument({
      basePath: '/previews/pr-9',
      lang: 'ar-SA',
      dir: 'rtl',
      seo: {
        title: 'Show "One"',
        description: 'Desc',
        canonicalUrl: 'https://example.com/show/1',
        imageUrl: 'https://example.com/poster.jpg',
        ogType: 'video.tv_show',
      },
      bodyHtml: '<main>Hi</main>',
      themeCss: ':root{--bg:#000}',
    });
    assert.ok(tvDoc.includes('<base href="/previews/pr-9/" />'));
    assert.ok(tvDoc.includes('"TVSeries"'));
    assert.ok(tvDoc.includes('id="openclient-ssr-theme"'));

    const epDoc = renderSsrDocument({
      basePath: '/',
      seo: { title: 'Ep 1', ogType: 'video.other' },
      bodyHtml: '',
    });
    assert.ok(epDoc.includes('"VideoObject"'));
  });
});
