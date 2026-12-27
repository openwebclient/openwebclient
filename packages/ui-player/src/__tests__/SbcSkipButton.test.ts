import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSkipButton } from '@openwebclient/ui-player/SbcSkipButton';
import { mountComponent } from '#test-harness';

describe('SbcSkipButton', () => {
  it('renders skip button label, responds to attribute updates, and emits sbc-skip-segment', () => {
    const { el, root, dispatched } = mountComponent(SbcSkipButton, {
      attrs: { label: 'Skip Intro', 'segment-type': 'intro' },
    });
    el.setAttribute('label', 'Skip Recap');
    root.querySelector('button[data-action="skip"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-skip-segment');
    assert.equal(dispatched[0]?.detail['label'], 'Skip Recap');

    el.setAttribute('visible', 'false');
    assert.equal(root.innerHTML, '');
  });
});
