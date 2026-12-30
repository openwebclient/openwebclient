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
});
