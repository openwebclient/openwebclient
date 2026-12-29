import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { asDomDouble } from '#test-harness';
import { mountPlayerInSlot, queryWorkbenchElements, unmountPlayerFromSlot } from '../appElements.ts';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';

describe('workbench/appElements', () => {
  it('mounts and unmounts player slot elements and queries persistent shell DOM containers safely', () => {
    const appended: unknown[] = [];
    const createdEl = { id: '', stopCalls: 0, removeCalls: 0, stop() { this.stopCalls += 1; }, remove() { this.removeCalls += 1; } };
    const slot = asDomDouble<HTMLElement>({
      innerHTML: 'stale',
      contains: (node: unknown) => appended.includes(node),
      appendChild: (node: unknown) => { appended.push(node); return node; },
    });

    const prevDoc = globalThis.document;
    Reflect.set(globalThis, 'document', {
      createElement: () => createdEl,
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
    });

    try {
      const mounted = mountPlayerInSlot(slot, null);
      assert.equal(mounted, asDomDouble<SbcVideoPlayer>(createdEl));
      assert.equal(createdEl.id, 'player');
      assert.equal(mountPlayerInSlot(slot, mounted), mounted);

      const cleared = unmountPlayerFromSlot(slot, mounted);
      assert.equal(cleared, null);
      assert.equal(createdEl.stopCalls, 1);
      assert.equal(createdEl.removeCalls, 1);
      assert.equal(slot.innerHTML, '');

      const els = queryWorkbenchElements();
      assert.equal(els.viewHostEl, null);
      assert.equal(els.navEl, null);
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
