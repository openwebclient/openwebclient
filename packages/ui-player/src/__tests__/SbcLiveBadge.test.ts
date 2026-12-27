import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcLiveBadge } from '@openwebclient/ui-player/SbcLiveBadge';
import { mountComponent } from '#test-harness';

describe('SbcLiveBadge', () => {
  it('renders LIVE or behind-live jump button and emits sbc-jump-live', () => {
    const { el, root, dispatched } = mountComponent(SbcLiveBadge, {
      attrs: { 'behind-sec': '0' },
    });
    assert.ok(root.innerHTML.includes('>LIVE<'));

    el.setAttribute('behind-sec', '42');
    assert.ok(root.innerHTML.includes('-42s BEHIND LIVE'));
    root.querySelector('button[data-action="jump-live"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-jump-live');
    assert.equal(dispatched[0]?.detail['behindSec'], 42);

    el.setAttribute('live', 'false');
    assert.equal(root.innerHTML, '');
  });
});
