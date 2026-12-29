import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBinder } from '../index.ts';

describe('app-kit/shell eventBinder', () => {
  it('binds, triggers optional re-renders, and unbinds CustomEvent listeners cleanly', () => {
    const target = new EventTarget();
    let renders = 0;
    let received = '';
    const { on, unbind } = createEventBinder(target, () => { renders += 1; });

    on<{ path: string }>('sbc-navigate', (d) => { received = d.path; }, true);
    target.dispatchEvent(new CustomEvent('sbc-navigate', { detail: { path: '/servers' } }));
    assert.equal(received, '/servers');
    assert.equal(renders, 1);

    unbind();
    target.dispatchEvent(new CustomEvent('sbc-navigate', { detail: { path: '/admin' } }));
    assert.equal(received, '/servers');
    assert.equal(renders, 1);
  });
});
