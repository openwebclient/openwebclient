import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core';
import { bindContainerDisplayMatrix } from '@openwebclient/ui-chrome';
import { getActiveTheme, resetThemeManager, subscribeTheme } from '@openwebclient/ui-tokens/theme';
import { createServerConnectionStore } from '../../servers/serverConnectionStore.ts';
import { createServerPresentationBridge } from '../serverPresentationBridge.ts';

const createMemoryStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { map.set(key, value); },
  };
};

describe('createServerPresentationBridge (#200)', () => {
  it('switches theme and Display Matrix mode on SERVER_PROFILE_CHANGED with reduced-motion fallback', async () => {
    resetThemeManager();
    const storage = createMemoryStorage();
    const eventBus = createEventBus();
    const displayController = bindContainerDisplayMatrix(
      { clientWidth: 1280, clientHeight: 720 },
      { targetId: 'desktop-web', clientClass: 'browser', supportsPointer: true, inputMode: 'pointer' },
      { strictBinding: false, overrideDimensions: { width: 1280, height: 720 } },
    );

    const bridge = createServerPresentationBridge({
      eventBus,
      displayController,
      storage,
      motionMode: 'reduced',
      document: null,
    });

    const store = createServerConnectionStore({
      storage,
      eventBus,
      initialProfiles: [
        {
          id: 'srv-a',
          name: 'Server A',
          targetUrl: 'https://a.example.com',
          mode: 'direct',
          flavor: 'jellyfin',
          defaultThemeId: 'warm-sepia',
          defaultDisplayMode: 'desktop-wide',
        },
        {
          id: 'srv-b',
          name: 'Server B',
          targetUrl: 'https://b.example.com',
          mode: 'direct',
          flavor: 'ott',
          defaultThemeId: 'velvet-noir',
          defaultDisplayMode: 'tv-10ft',
          autoApplyPresentation: false,
        },
      ],
    });

    const waitForTheme = (expectedId: string): Promise<void> => new Promise((resolve, reject) => {
      if (getActiveTheme().id === expectedId) { resolve(); return; }
      const timer = setTimeout(() => { unsub(); reject(new Error(`Timed out waiting for theme ${expectedId}, got ${getActiveTheme().id}`)); }, 1500);
      const unsub = subscribeTheme((t) => {
        if (t.id === expectedId) { clearTimeout(timer); unsub(); resolve(); }
      });
    });

    const settled = waitForTheme('warm-sepia');
    store.switchActive('srv-a');
    await settled;

    assert.equal(getActiveTheme().id, 'warm-sepia');
    assert.equal(displayController.getLayout().mode, 'desktop-wide');

    // autoApplyPresentation: false preserves current theme & layout
    store.switchActive('srv-b');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(getActiveTheme().id, 'warm-sepia');

    // autoThemeOnServerSwitch: false preserves manual overrides
    bridge.setAutoThemeOnServerSwitch(false);
    assert.equal(bridge.getAutoThemeOnServerSwitch(), false);
    await bridge.setManualThemeOverride('high-contrast-light');
    await bridge.setManualDisplayModeOverride('tv-compact');
    assert.equal(getActiveTheme().id, 'high-contrast-light');
    assert.equal(displayController.getLayout().mode, 'tv-compact');

    store.switchActive('srv-a');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(getActiveTheme().id, 'high-contrast-light');

    // One-click reset clears manual overrides and restores active server presentation
    bridge.setAutoThemeOnServerSwitch(true);
    await bridge.resetPresentationOverrides(store.getActive());
    assert.equal(getActiveTheme().id, 'warm-sepia');
    assert.deepEqual(bridge.getManualOverrides(), { manualThemeId: null, manualDisplayMode: null });

    // Save with activate=true emits SERVER_PROFILE_CHANGED; reset with auto=false falls back to DEFAULT_THEME_ID
    const savedSettled = waitForTheme('velvet-noir');
    store.save({
      id: 'srv-c',
      name: 'Server C',
      targetUrl: 'https://c.example.com',
      mode: 'direct',
      flavor: 'jellyfin',
      defaultThemeId: 'velvet-noir',
      defaultDisplayMode: 'light',
    }, true);
    await savedSettled;
    assert.equal(getActiveTheme().id, 'velvet-noir');

    bridge.setAutoThemeOnServerSwitch(false);
    await bridge.resetPresentationOverrides(null);
    assert.equal(getActiveTheme().id, 'midnight-cinema');

    bridge.dispose();
    displayController.disconnect();
  });
});
