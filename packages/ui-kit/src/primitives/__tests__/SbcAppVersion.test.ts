import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcAppVersion } from '../SbcAppVersion.ts';
import { mountComponent } from '#test-harness';

describe('SbcAppVersion', () => {
  it('renders version badge asynchronously from manifest or fallback', async () => {
    const { el, root } = mountComponent(SbcAppVersion);
    await el.loadManifest();
    assert.match(root.innerHTML, /<span>/);
  });
});
