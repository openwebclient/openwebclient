import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escapeHtml, escapeHtmlAttr } from '../escapeHtml.ts';

describe('core/web escapeHtml', () => {
  it('escapes HTML and attribute special characters safely', () => {
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml("O'Brien & <Co> \"1\""), 'O&#39;Brien &amp; &lt;Co&gt; &quot;1&quot;');
    assert.equal(escapeHtmlAttr('<meta "x&y">'), '&lt;meta &quot;x&amp;y&quot;&gt;');
  });
});
