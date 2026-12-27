import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createComputed, createSignal } from '#core/store/signals';

describe('createSignal & createComputed', () => {
  it('should notify signal and computed subscribers only when values change', () => {
    const count = createSignal<unknown>(1);
    const doubled = createComputed([count], (v) => Number(v) * 2);
    const observed: number[] = [];
    doubled.subscribe((val) => observed.push(val));

    count.set(1);
    count.set(4);

    assert.equal(doubled.get(), 8);
    assert.deepEqual(observed, [8]);
    doubled.dispose();
  });
});
