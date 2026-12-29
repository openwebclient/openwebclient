import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcGuidedTour } from '../SbcGuidedTour.ts';
import { mountComponent } from '#test-harness';

describe('SbcGuidedTour', () => {
  it('tracks step completion, emits step events, and persists dismissal', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    };

    const { el, root, dispatched } = mountComponent(SbcGuidedTour, {
      props: {
        storage,
        storageKey: 'tour.test',
        steps: [
          { id: 'step-1', stepNumber: 1, title: 'Probe Route', why: 'Verify layout', ctaLabel: 'Run' },
        ],
      },
    });

    assert.equal(el.getState().totalCount, 1);
    assert.match(root.innerHTML, /box-sizing:border-box/);
    assert.match(root.innerHTML, /@media \(max-width:640px\)/);
    assert.match(root.innerHTML, /focus-visible/);
    root.querySelector('button[data-tour-action="step-1"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-tour-step');
    assert.equal(dispatched[0]?.detail['stepId'], 'step-1');

    assert.equal(el.completeStep('step-1'), true);
    assert.equal(el.getState().allDone, true);

    el.dismiss();
    assert.equal(el.getState().dismissed, true);
    assert.equal(store.get('tour.test'), '1');
    assert.equal(dispatched[1]?.type, 'sbc-tour-dismiss');

    el.reopen();
    assert.equal(el.getState().dismissed, false);
    assert.equal(store.has('tour.test'), false);
  });
});
