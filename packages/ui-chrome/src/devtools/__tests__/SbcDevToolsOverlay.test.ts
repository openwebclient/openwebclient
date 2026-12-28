import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcDevToolsOverlay } from '../SbcDevToolsOverlay.ts';
import { mountComponent } from '#test-harness';

describe('SbcDevToolsOverlay', () => {
  it('elevates host [open], disables manual layout controls under strictBinding, and dispatches layout events', () => {
    const dev = mountComponent(SbcDevToolsOverlay, {
      props: {
        open: true,
        snapshot: {
          targetId: 'desktop-web',
          layoutControl: {
            activeMode: 'desktop-standard',
            navChrome: 'top-bar',
            strictBinding: true,
            isOverridden: false,
            overrideMode: 'auto',
            scale01: 0.6,
            containerWidth: 1280,
            containerHeight: 800,
            modeOptions: [{ id: 'auto', label: 'Auto' }, { id: 'mobile-compact', label: 'Mobile' }],
          },
        },
      },
    });

    assert.equal(dev.el.hasAttribute('open'), true);
    const html = dev.root.innerHTML;
    assert.ok(html.includes(':host([open]){position:relative;z-index:10001}'));
    assert.ok(html.includes('Auto layout is locked to live viewport size'));
    assert.ok(html.includes('data-layout-scale="true" aria-label="Dogfood Scale 0 to 1" disabled aria-disabled="true"'));

    const strictInput = dev.root.querySelector('input[data-layout-strict]');
    assert.ok(strictInput);
    strictInput.checked = false;
    strictInput.dispatchEvent({ type: 'change' });

    const scaleInput = dev.root.querySelector('input[data-layout-scale]');
    assert.ok(scaleInput);
    scaleInput.value = '0.25';
    scaleInput.dispatchEvent({ type: 'input' });
    dev.el.snapshot = {
      targetId: 'desktop-web',
      layoutControl: {
        activeMode: 'tablet-split', navChrome: 'top-bar-drawer', strictBinding: false,
        isOverridden: true, overrideMode: 'auto', scale01: 0.25,
        containerWidth: 720, containerHeight: 800, modeOptions: [{ id: 'auto', label: 'Auto' }],
      },
    };
    scaleInput.dispatchEvent({ type: 'change' });

    const modeBtn = dev.root.querySelector('button[data-layout="mobile-compact"]');
    modeBtn?.click();

    const eventTypes = dev.dispatched.map((e) => e.type);
    assert.ok(eventTypes.includes('sbc-devtools-layout-strict-change'));
    assert.ok(eventTypes.includes('sbc-devtools-layout-scale-change'));
    dev.el.disconnectedCallback();
  });

  it('renders pending backend source state with disabled reason and polite status, guarding activation', () => {
    const dev = mountComponent(SbcDevToolsOverlay, {
      props: {
        open: true,
        snapshot: {
          backendFlavor: 'jellyfin',
          backendOptions: [
            { id: 'jellyfin', label: 'Jellyfin Server' },
            { id: 'ott', label: 'Streaming OTT' },
          ],
          sourceBusyFlavor: 'ott',
        },
      },
    });

    const html = dev.root.innerHTML;
    assert.ok(html.includes('data-source="ott" aria-disabled="true" aria-busy="true"'));
    assert.ok(html.includes('Switching…'));

    dev.root.querySelector('button[data-source="ott"]')?.click();
    assert.equal(dev.dispatched.some((event) => event.type === 'sbc-devtools-source-change'), false);
    dev.root.querySelector('button[data-source="jellyfin"]')?.click();
    assert.ok(dev.dispatched.some((event) => event.type === 'sbc-devtools-source-change'));
    dev.el.disconnectedCallback();
  });
});
