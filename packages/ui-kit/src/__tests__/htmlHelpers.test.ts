import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { emitComponentEvent, escapeHtml, sanitizeCssUrl, setComponentTranslator, tComponent } from '../htmlHelpers.ts';

describe('htmlHelpers', () => {
  afterEach(() => {
    setComponentTranslator(null);
  });

  it('escapes HTML special characters including single quotes', () => {
    assert.equal(escapeHtml("O'Brien & <Co> \"1\""), 'O&#39;Brien &amp; &lt;Co&gt; &quot;1&quot;');
  });

  it('sanitizes CSS URLs and blocks javascript/injection breakouts', () => {
    assert.equal(sanitizeCssUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeCssUrl("https://cdn.example.com/a.jpg') ;"), 'https://cdn.example.com/a.jpg;');
    assert.equal(sanitizeCssUrl('/images/poster.webp'), '/images/poster.webp');
    assert.equal(sanitizeCssUrl('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
  });

  it('resolves translator overrides and emits CustomEvents', () => {
    assert.equal(tComponent('missing.key', 'Fallback'), 'Fallback');
    setComponentTranslator((k) => (k === 'hello' ? 'Hola' : k));
    assert.equal(tComponent('hello', 'Hello'), 'Hola');
    assert.equal(tComponent('other', 'Default'), 'Default');

    const dispatched: Event[] = [];
    emitComponentEvent({ dispatchEvent: (e: Event) => { dispatched.push(e); return true; } } as EventTarget, 'sbc-ping', { ok: true });
    assert.equal(dispatched[0]?.type, 'sbc-ping');
  });
});
