import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SUPPORTED_SDUI_SCHEMA_VERSION,
  sanitizeSduiProps,
  validateSduiDocument,
} from '#core/sdui/validateSduiDocument';

describe('validateSduiDocument & sanitizeSduiProps', () => {
  it('should strip prototype-pollution keys, inline event handlers, raw HTML sinks, and unsafe URLs', () => {
    const clean = sanitizeSduiProps({
      title: 'Safe',
      onclick: 'alert(1)',
      innerHTML: '<img src=x>',
      href: 'javascript:alert(1)',
      nested: { constructor: 'bad', ok: 42 },
      nanVal: Number.NaN,
    });

    assert.equal(clean['title'], 'Safe');
    assert.equal('onclick' in clean, false);
    assert.equal('innerHTML' in clean, false);
    assert.equal('href' in clean, false);
    assert.equal(clean['nanVal'], undefined);
    assert.deepEqual(clean['nested'], { ok: 42 });
  });

  it('should validate schemaVersion, layoutId, etag, and section descriptors while rejecting malformed payloads', () => {
    const bad = validateSduiDocument({ schemaVersion: 99, layoutId: '', sections: 'not-array' });
    assert.equal(bad.ok, false);

    const good = validateSduiDocument({
      schemaVersion: SUPPORTED_SDUI_SCHEMA_VERSION,
      layoutId: 'home',
      etag: 'v1',
      ttlSeconds: 30,
      sections: [
        {
          id: 'hero',
          componentType: 'sbc-hero',
          props: { heading: 'Now Streaming', innerHTML: '<script>' },
          actions: {
            play: { type: 'navigate', target: '/watch/1' },
            xss: { type: 'navigate', target: 'javascript:evil()' },
          },
        },
      ],
    });

    assert.equal(good.ok, true);
    if (!good.ok) return;
    assert.equal(good.document.ttlSeconds, 30);
    assert.equal('innerHTML' in (good.document.sections[0]?.props ?? {}), false);
    assert.equal(good.document.sections[0]?.actions?.['play']?.target, '/watch/1');
    assert.equal(good.document.sections[0]?.actions?.['xss']?.target, undefined);
  });
});
