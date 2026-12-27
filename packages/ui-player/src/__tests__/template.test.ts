import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatTimecode, queryPlayerElements, renderPlayerMarkup } from '@openwebclient/ui-player/template';
import { asDomDouble, MockShadowRoot } from '#test-harness';

describe('template', () => {
  it('formats timecodes cleanly and renders/queries integrated player HUD elements', () => {
    assert.equal(formatTimecode(0), '00:00');
    assert.equal(formatTimecode(75), '01:15');
    assert.equal(formatTimecode(3661), '1:01:01');

    const root = new MockShadowRoot();
    root.innerHTML = renderPlayerMarkup();
    const els = queryPlayerElements(asDomDouble<ShadowRoot>(root));
    assert.ok(els.stage);
    assert.ok(els.video);
    assert.ok(els.scrubber);
    assert.ok(els.btnPlay);
  });
});
