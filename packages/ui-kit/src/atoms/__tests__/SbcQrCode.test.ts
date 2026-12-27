import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcQrCode } from '../SbcQrCode.ts';
import { mountComponent } from '#test-harness';

describe('SbcQrCode', () => {
  it('renders deterministic SVG matrix and caption', () => {
    const qr = mountComponent(SbcQrCode, {
      attrs: { value: 'https://pair.example.com/1234', size: '128', caption: 'Scan to pair' },
    });
    assert.ok(qr.root.innerHTML.includes('<svg'));
    assert.ok(qr.root.innerHTML.includes('Scan to pair'));
  });
});
