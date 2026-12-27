import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyDeviceTargetPresentation,
  DEVICE_TARGET_OPTIONS,
  formatDeviceCapabilitySummary,
  resolveDeviceUiMode,
} from '../devicePresentation.ts';

describe('theme/devicePresentation', () => {
  it('maps declarative device capabilities to tv, mobile, and desktop presentation modes', () => {
    assert.equal(DEVICE_TARGET_OPTIONS.length, 7);
    assert.equal(resolveDeviceUiMode({ targetId: 'tizen', clientClass: 'smart-tv' }), 'tv');
    assert.equal(resolveDeviceUiMode({ targetId: 'playstation', clientClass: 'console' }), 'tv');
    assert.equal(resolveDeviceUiMode({ targetId: 'mobile-web', clientClass: 'browser', supportsTouch: true, supportsPointer: false }), 'mobile');
    assert.equal(resolveDeviceUiMode({ targetId: 'desktop-web', clientClass: 'browser', supportsPointer: true }), 'desktop');

    const attrs = new Map<string, string>();
    const props = new Map<string, string>();
    const root = {
      setAttribute: (k: string, v: string) => { attrs.set(k, v); },
      style: { setProperty: (k: string, v: string) => { props.set(k, v); } },
    };

    const res = applyDeviceTargetPresentation(
      {
        targetId: 'tizen',
        label: 'Samsung Tizen',
        clientClass: 'smart-tv',
        safeAreaInsetPx: 32,
        requiresVirtualKeyboard: true,
        playbackProfile: { maxBitrateKbps: 12000 },
      },
      root,
    );

    assert.equal(res.uiMode, 'tv');
    assert.equal(res.safeAreaInsetPx, 32);
    assert.equal(res.requiresVirtualKeyboard, true);
    assert.equal(attrs.get('data-ui-mode'), 'tv');
    assert.equal(attrs.get('data-device-target'), 'tizen');
    assert.equal(props.get('--sbc-safe-area-inset'), '32px');
    assert.ok(formatDeviceCapabilitySummary({ targetId: 'tizen', label: 'Samsung Tizen', clientClass: 'smart-tv', safeAreaInsetPx: 32 }).includes('32px overscan'));
  });
});
