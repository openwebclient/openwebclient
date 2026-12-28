import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcThemeToggle } from '../SbcThemeToggle.ts';
import { mountComponent } from '#test-harness';

describe('SbcThemeToggle', () => {
  it('toggles between dark and light modes and emits sbc-theme-change', () => {
    const { el, root, dispatched } = mountComponent(SbcThemeToggle, {
      attrs: { mode: 'dark' },
    });

    assert.equal(el.mode, 'dark');
    assert.equal(el.getAttribute('aria-pressed'), 'false');

    root.querySelector('button[data-action="toggle-theme"]')?.click();
    assert.equal(el.mode, 'light');
    assert.equal(el.getAttribute('aria-pressed'), 'true');
    assert.equal(dispatched[0]?.type, 'sbc-theme-change');
    assert.equal(dispatched[0]?.detail['mode'], 'light');

    el.click();
    assert.equal(el.mode, 'dark');
    assert.equal(dispatched[1]?.detail['mode'], 'dark');
  });
});
