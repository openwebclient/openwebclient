import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSettingsRouter } from '@openwebclient/ui-account';
import { mountComponent } from '#test-harness';

describe('SbcSettingsRouter', () => {
  it('mounts once, toggles tabs/panes in-place without rewriting innerHTML, and emits events', () => {
    const { el, root, dispatched } = mountComponent(SbcSettingsRouter, {
      props: { settings: { appLanguage: 'en-US' }, deviceInfo: { targetId: 'desktop-web' } },
    });

    const serversSlot = root.querySelector('slot[name="servers"]');
    const serversPane = root.querySelector('[data-pane="servers"]');
    assert.ok(root.querySelector('button[data-tab="servers"]'));
    assert.ok(root.querySelector('button[data-tab="subtitles"]'));
    assert.ok(serversSlot);
    assert.ok(root.querySelector('slot[name="subtitles"]'));
    assert.ok(root.querySelector('slot[name="appearance"]'));
    assert.equal(serversPane?.hasAttribute('hidden'), true);

    const serversTab = root.querySelector('button[data-tab="servers"]');
    serversTab?.click();
    assert.equal(el.activeTab, 'servers');
    assert.equal(serversPane?.hasAttribute('hidden'), false);
    assert.equal(root.querySelector('slot[name="servers"]'), serversSlot, 'Slot node must not be recreated on tab change');
    assert.ok(dispatched.some((e) => e.type === 'sbc-settings-tab-change'));

    const privTab = root.querySelector('button[data-tab="privacy"]');
    privTab?.click();
    const clearBtn = root.querySelector('button[data-privacy="clear-watch-history"]');
    clearBtn?.click();
    assert.ok(dispatched.some((e) => e.type === 'sbc-privacy-action'));
  });

  it('renders backend summary, scopes tabs to backend capabilities, and emits sbc-open-connection-flow', () => {
    const { el, root, dispatched } = mountComponent(SbcSettingsRouter, {
      props: {
        settings: { appLanguage: 'en-US' },
        deviceInfo: { targetId: 'desktop-web' },
        backendSummary: {
          diLayer: 'HTTPS / OTT Catalog',
          providerLabel: 'OpenClient OTT',
          endpoint: 'https://ott.example.com',
          sessionStatus: 'Guest',
          supportedTabs: ['general', 'servers'],
        },
      },
    });

    const summaryEl = root.querySelector('[data-bind="backend-summary"]');
    assert.equal(summaryEl?.hasAttribute('hidden'), false);
    assert.ok(summaryEl?.textContent.includes('HTTPS / OTT Catalog'));
    assert.ok(summaryEl?.textContent.includes('OpenClient OTT'));
    assert.equal(root.querySelector('button[data-tab="subtitles"]')?.hasAttribute('hidden'), true);
    assert.equal(root.querySelector('button[data-tab="servers"]')?.hasAttribute('hidden'), false);

    root.querySelector('[data-action="open-connection-flow"]')?.click();
    assert.ok(dispatched.some((e) => e.type === 'sbc-open-connection-flow'));

    el.backendSummary = { diLayer: 'Local Mock Sandbox', supportedTabs: ['servers'] };
    assert.equal(el.activeTab, 'servers');
  });
});
