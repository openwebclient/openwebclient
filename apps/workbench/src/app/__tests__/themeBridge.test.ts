import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcThemeToggle } from '@openwebclient/ui-chrome';
import { mountComponent } from '#test-harness';
import { bindWorkbenchThemeToggle, initWorkbenchTheme } from '../themeBridge.ts';

describe('workbench/themeBridge', () => {
  it('initializes theme polarity cleanly and binds SbcThemeToggle change callbacks', () => {
    const preset = initWorkbenchTheme();
    assert.ok(preset.id.length > 0);

    const { el, root } = mountComponent(SbcThemeToggle, { attrs: { mode: 'dark' } });
    const modes: string[] = [];
    bindWorkbenchThemeToggle(el, (mode) => modes.push(mode));
    root.querySelector('button[data-action="toggle-theme"]')?.click();
    assert.deepEqual(modes, ['light']);
    el.disconnectedCallback();
  });
});
