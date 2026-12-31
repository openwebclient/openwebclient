import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcGuidedTour } from '../SbcGuidedTour.ts';
import type { GuidedTourStorageLike } from '../types.ts';
import { mountComponent } from '#test-harness';

const createMemoryStorage = (initial: Record<string, string> = {}): { storage: GuidedTourStorageLike; store: Map<string, string> } => {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    store,
    storage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    },
  };
};

describe('SbcGuidedTour', () => {
  it('tracks step completion, emits sbc-tour-complete and sbc-tour-dismiss, and persists state', () => {
    const { storage, store } = createMemoryStorage();
    let actionCount = 0;

    const { el, root, dispatched } = mountComponent(SbcGuidedTour, {
      props: {
        storage,
        storageKey: 'tour.test',
        onStepAction: () => { actionCount += 1; },
        steps: [
          { id: 'step-1', stepNumber: 1, title: 'Probe Route', why: 'Verify layout', ctaLabel: 'Run' },
        ],
      },
    });

    assert.equal(el.getState().totalCount, 1);
    assert.match(root.innerHTML, /box-sizing:border-box/);
    assert.match(root.innerHTML, /@media \(max-width:640px\)/);
    assert.match(root.innerHTML, /focus-visible/);
    assert.match(root.innerHTML, /prefers-reduced-motion:reduce/);
    assert.match(root.innerHTML, /data-tour-action="dismiss"[^>]*>Dismiss<\/button>/);

    const stepItem = root.querySelector('li[data-tour-step="step-1"]');
    const stepBtn = root.querySelector('button[data-tour-action="step-1"]');
    const progressEl = root.querySelector('.progress');
    const dismissBtn = root.querySelector('button[data-tour-action="dismiss"]');
    assert.ok(stepItem && stepBtn && progressEl && dismissBtn);

    // Simulate keyboard focus on the dismiss button inside ShadowRoot
    Reflect.set(root, 'activeElement', dismissBtn);

    stepBtn.click();
    assert.equal(actionCount, 1);
    assert.equal(dispatched[0]?.type, 'sbc-tour-step');
    assert.equal(dispatched[0]?.detail['stepId'], 'step-1');

    assert.equal(el.completeStep('step-1'), true);
    assert.equal(el.completeStep('step-1'), false);
    assert.equal(el.getState().allDone, true);
    assert.equal(store.get('tour.test.steps'), JSON.stringify(['step-1']));

    // Verify in-place DOM patching preserved node identity and activeElement focus
    assert.equal(root.querySelector('li[data-tour-step="step-1"]'), stepItem);
    assert.equal(root.querySelector('button[data-tour-action="step-1"]'), stepBtn);
    assert.equal(root.querySelector('.progress'), progressEl);
    assert.equal(root.querySelector('button[data-tour-action="dismiss"]'), dismissBtn);
    assert.equal(Reflect.get(root, 'activeElement'), dismissBtn);

    assert.equal(dispatched[1]?.type, 'sbc-tour-complete');
    assert.deepEqual(dispatched[1]?.detail['completedSteps'], ['step-1']);
    assert.equal(dispatched[1]?.detail['totalCount'], 1);

    assert.equal(stepBtn.textContent, 'Completed');
    assert.equal(stepBtn.hasAttribute('disabled'), true);
    assert.equal(stepBtn.getAttribute('aria-disabled'), 'true');
    assert.equal(stepItem.classList.contains('is-done'), true);
    assert.equal(stepItem.getAttribute('data-step-done'), 'true');
    stepBtn.click();
    assert.equal(actionCount, 1);
    assert.equal(dispatched.length, 2);

    assert.match(progressEl.textContent, /1\/1 Quests Complete/);
    assert.equal(dismissBtn.textContent, 'Done · Hide');

    el.dismiss();
    assert.equal(el.getState().dismissed, true);
    assert.equal(store.get('tour.test'), '1');
    assert.equal(store.get('tour.test.steps'), JSON.stringify(['step-1']));
    assert.equal(dispatched[2]?.type, 'sbc-tour-dismiss');
    assert.equal(root.querySelector('button[data-tour-action="dismiss"]'), dismissBtn);

    el.reopen();
    assert.equal(el.getState().dismissed, false);
    assert.equal(store.has('tour.test'), false);
    assert.equal(store.get('tour.test.steps'), JSON.stringify(['step-1']));
    assert.equal(root.querySelector('button[data-tour-action="dismiss"]'), dismissBtn);
    assert.equal(Reflect.get(root, 'activeElement'), dismissBtn);
  });

  it('restores completedSteps from storage, stays backwards-compatible with legacy dismissed-only entries, and ignores malformed JSON safely', () => {
    const { storage } = createMemoryStorage({
      'tour.restore': '1',
      'tour.restore.steps': JSON.stringify(['step-1', 42, '', 'unknown-step']),
      'tour.legacy': '1',
    });

    const { el, root } = mountComponent(SbcGuidedTour, {
      props: {
        storage,
        storageKey: 'tour.restore',
        steps: [
          { id: 'step-1', stepNumber: 1, title: 'Step 1', why: 'First', ctaLabel: 'Go 1' },
          { id: 'step-2', stepNumber: 2, title: 'Step 2', why: 'Second', ctaLabel: 'Go 2' },
        ],
      },
    });

    assert.equal(el.getState().dismissed, true);
    assert.deepEqual(el.getState().completedSteps, ['step-1']);
    assert.equal(el.getState().completedCount, 1);
    assert.equal(el.getState().allDone, false);
    assert.equal(root.querySelector('button[data-tour-action="step-1"]')?.hasAttribute('disabled'), true);
    assert.equal(root.querySelector('button[data-tour-action="step-2"]')?.hasAttribute('disabled'), false);

    el.storageKey = 'tour.legacy';
    assert.equal(el.getState().dismissed, true);
    assert.deepEqual(el.getState().completedSteps, []);

    el.storageKey = 'tour.corrupt';
    storage.setItem('tour.corrupt.steps', '{not-json');
    el.connectedCallback();
    assert.deepEqual(el.getState().completedSteps, []);
    assert.equal(el.getState().allDone, false);
  });

  it('stays hidden without rendering an empty 0/0 card when steps are empty', () => {
    const { el, root } = mountComponent(SbcGuidedTour, {});
    assert.equal(el.hidden, true);
    assert.equal(el.getAttribute('data-tour-dismissed'), 'false');
    assert.equal(el.getAttribute('data-tour-complete'), 'false');
    assert.equal(root.innerHTML, '');

    el.steps = [{ id: 's1', stepNumber: 1, title: 'Step', why: 'Why', ctaLabel: 'Go' }];
    assert.equal(el.hidden, false);
    assert.match(root.innerHTML, /0\/1 Completed/);
  });
});
