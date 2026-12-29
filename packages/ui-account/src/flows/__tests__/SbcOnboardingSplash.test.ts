import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcOnboardingSplash } from '../SbcOnboardingSplash.ts';
import { mountComponent } from '#test-harness';

describe('SbcOnboardingSplash', () => {
  it('renders splash mode and advances through onboarding steps to emit complete or skip', () => {
    const splash = mountComponent(SbcOnboardingSplash, {
      attrs: { mode: 'splash', 'app-name': 'OpenClient', status: 'Ready' },
    });
    assert.ok(splash.root.innerHTML.includes('OpenClient'));
    assert.ok(splash.root.innerHTML.includes('Ready'));

    const { root, dispatched } = mountComponent(SbcOnboardingSplash, {
      props: { steps: [{ id: 's1', title: 'Step 1', description: 'Desc' }] },
    });
    root.querySelector('button[data-action="complete"]')?.click();
    root.querySelector('button[data-action="skip"]')?.click();
    assert.deepEqual(dispatched.map((e) => e.detail['action']), ['complete', 'skip']);
  });
});
