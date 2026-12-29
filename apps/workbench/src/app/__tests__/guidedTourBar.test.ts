import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcGuidedTour } from '@openwebclient/ui-chrome';
import { mountComponent } from '#test-harness';
import {
  GUIDED_TOUR_STEPS,
  GUIDED_TOUR_STORAGE_KEY,
  mountGuidedTourBar,
  type GuidedTourStepId,
  type GuidedTourStorageLike,
} from '../guidedTourBar.ts';

describe('workbench/guidedTourBar', () => {
  it('mounts guided tour steps, tracks step completion, and persists dismissal', () => {
    const map = new Map<string, string>();
    const storage: GuidedTourStorageLike = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => { map.set(k, v); },
      removeItem: (k) => { map.delete(k); },
    };

    const { el, root } = mountComponent(SbcGuidedTour);
    const clicks: GuidedTourStepId[] = [];
    const ctrl = mountGuidedTourBar(el, {
      storage,
      onStepAction: (id) => clicks.push(id),
    });

    assert.equal(GUIDED_TOUR_STEPS.length, 3);
    root.querySelector('button[data-tour-action="player"]')?.click();
    assert.deepEqual(clicks, ['player']);
    assert.equal(ctrl.completeStep('player'), true);
    assert.equal(ctrl.getState().completedSteps.includes('player'), true);

    ctrl.dismiss();
    assert.equal(map.get(GUIDED_TOUR_STORAGE_KEY), '1');
    ctrl.reopen();
    assert.equal(el.hidden, false);
    el.disconnectedCallback();
  });
});
