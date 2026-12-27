import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { queryPlayerElements } from '@openwebclient/ui-player/sync/playerElements';
import { renderPlayerMarkup } from '@openwebclient/ui-player/template';
import { asDomDouble, MockShadowRoot } from '#test-harness';

describe('playerElements', () => {
  it('queries all required HUD elements from player ShadowRoot markup', () => {
    const root = new MockShadowRoot();
    root.innerHTML = renderPlayerMarkup();
    const els = queryPlayerElements(asDomDouble<ShadowRoot>(root));
    assert.ok(els.stage);
    assert.ok(els.viewport);
    assert.ok(els.video);
    assert.ok(els.scrubber);
    assert.ok(els.selAudio);
    assert.ok(els.selSub);
    assert.ok(els.qosBar);
  });
});
