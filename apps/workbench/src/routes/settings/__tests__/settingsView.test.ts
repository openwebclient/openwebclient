import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SbcSettingsPanel } from '#src/index.js';
import { asDomDouble } from '#test-harness';
import { renderSettingsView } from '../settingsView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/settingsView', () => {
  it('syncs store settings, device diagnostics, and runtime server switcher onto /settings', () => {
    const settingsEl = asDomDouble<SbcSettingsPanel>({ settings: {}, deviceInfo: null });
    const serverSwitcherEl = asDomDouble<HTMLElement>({});
    let renderedHost: HTMLElement | null = null;
    const ctx = createViewTestContext({
      route: '/settings',
      els: { settingsEl, serverSwitcherEl },
      renderServerSwitcher: (host) => {
        renderedHost = host;
      },
    });

    renderSettingsView(ctx);
    assert.equal(settingsEl.deviceInfo?.['targetId'], ctx.deviceContext.targetId);
    assert.equal(settingsEl.deviceInfo?.['clientClass'], ctx.deviceContext.clientClass);
    assert.equal(settingsEl.deviceInfo?.['packaged'], ctx.router.packaged);
    assert.equal(renderedHost, serverSwitcherEl);
  });
});
