import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applySanitizedPropsToElement,
  buildSafeSduiTagAllowlist,
  DEFAULT_SDUI_TAG_ALLOWLIST,
  matchSectionAction,
  SAFE_SDUI_TAG_PATTERN,
} from '../sduiAllowlist.ts';

describe('discovery/helpers/sduiAllowlist', () => {
  it('filters custom tag allowlists strictly to safe sbc-* tags and sanitizes props', () => {
    assert.equal(SAFE_SDUI_TAG_PATTERN.test('sbc-hero'), true);
    assert.equal(SAFE_SDUI_TAG_PATTERN.test('script'), false);
    assert.equal(DEFAULT_SDUI_TAG_ALLOWLIST['hero'], 'sbc-hero');

    const filtered = buildSafeSduiTagAllowlist({ ok: 'sbc-carousel', bad: 'div', xss: 'script' });
    assert.deepEqual(filtered, { ok: 'sbc-carousel' });

    const attrs = new Map<string, string>();
    const tHolder: object = { t: { setAttribute: (k: string, v: string) => { attrs.set(k, v); } } };
    const target: Element = Reflect.get(tHolder, 't');
    applySanitizedPropsToElement(target, { title: 'Hello', count: 3, open: true });
    assert.equal(attrs.get('title'), 'Hello');
    assert.equal(attrs.get('count'), '3');
    assert.equal(attrs.get('open'), '');

    const matched = matchSectionAction(
      {
        id: 'sec-1',
        componentType: 'hero',
        props: {},
        actions: { play: { type: 'navigate', target: '/player' } },
        usedFallback: false,
      },
      { action: 'play' },
    );
    assert.equal(matched?.actionKey, 'play');
  });
});
