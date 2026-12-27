import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_SDUI_TAG_ALLOWLIST } from '../sduiAllowlist.ts';
import { mountSduiShadowRoot } from '../sduiDomMount.ts';

describe('discovery/helpers/sduiDomMount', () => {
  it('falls back to SSR-safe HTML markup when ownerDocument is absent', () => {
    const hHolder: object = { h: {} };
    const rHolder: object = { r: { innerHTML: '' } };
    const host: HTMLElement = Reflect.get(hHolder, 'h');
    const root: ShadowRoot = Reflect.get(rHolder, 'r');

    mountSduiShadowRoot(
      host,
      root,
      {
        layoutId: 'home-1',
        etag: 'v1',
        skippedCount: 0,
        fallbackCount: 1,
        diagnostics: [],
        sections: [
          {
            id: 's1',
            componentType: 'hero',
            props: {},
            actions: {},
            usedFallback: true,
            appliedVariantArm: 'arm-a',
          },
        ],
      },
      DEFAULT_SDUI_TAG_ALLOWLIST,
    );

    assert.ok(root.innerHTML.includes('data-layout-id="home-1"'));
    assert.ok(root.innerHTML.includes('data-sdui-fallback="true"'));
    assert.ok(root.innerHTML.includes('data-sdui-arm="arm-a"'));
    assert.ok(root.innerHTML.includes('<sbc-hero></sbc-hero>'));
  });
});
