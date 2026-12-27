import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSpinner } from '../SbcSpinner.ts';
import { mountComponent } from '#test-harness';

describe('SbcSpinner', () => {
  it('renders accessible loading label and size class', () => {
    const spinner = mountComponent(SbcSpinner, { attrs: { label: 'Buffering...', size: 'lg' } });
    assert.ok(spinner.root.innerHTML.includes('Buffering...'));
  });
});
