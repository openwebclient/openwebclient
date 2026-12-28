import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escapeHtml, escapeHtmlAttr } from '../html.ts';

describe('primitives/html', () => {
  it('escapes all HTML special characters and handles nullish/primitive inputs', () => {
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml(undefined), '');
    assert.equal(escapeHtml(42), '42');
    assert.equal(escapeHtml(false), 'false');
    assert.equal(escapeHtml('plain text'), 'plain text');
    assert.equal(
      escapeHtml("O'Brien & <Co> \"1\""),
      'O&#39;Brien &amp; &lt;Co&gt; &quot;1&quot;',
    );
  });

  it('escapes HTML attribute characters without forcing apostrophe entities', () => {
    assert.equal(escapeHtmlAttr(null), '');
    assert.equal(escapeHtmlAttr(undefined), '');
    assert.equal(escapeHtmlAttr(100), '100');
    assert.equal(
      escapeHtmlAttr("<meta name='a' content=\"x&y\">"),
      "&lt;meta name='a' content=&quot;x&amp;y&quot;&gt;",
    );
  });
});
