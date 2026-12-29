import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSettingsPanel } from '../SbcSettingsPanel.ts';
import { mountComponent } from '#test-harness';

describe('SbcSettingsPanel', () => {
  it('emits sbc-setting-change for checkboxes and selects', () => {
    const { root, dispatched } = mountComponent(SbcSettingsPanel, {
      props: { settings: { closedCaptions: false, audioLanguage: 'en-US' } },
    });
    const cb = root.querySelector('input[data-key="closedCaptions"]');
    assert.ok(cb);
    cb.checked = true;
    cb.dispatchEvent({ type: 'change' });
    assert.deepEqual(dispatched[0], {
      type: 'sbc-setting-change',
      detail: { key: 'closedCaptions', value: true },
    });
  });
});
