import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSettingsRouter } from '@openwebclient/ui-account';
import { mountComponent } from '#test-harness';

describe('SbcSettingsRouter', () => {
  it('renders slotted Servers & Gateway, Captions, and Appearance tabs and emits events', () => {
    const { el, root, dispatched } = mountComponent(SbcSettingsRouter, {
      props: { settings: { appLanguage: 'en-US' }, deviceInfo: { targetId: 'desktop-web' } },
    });

    assert.ok(root.querySelector('button[data-tab="servers"]'));
    assert.ok(root.querySelector('button[data-tab="subtitles"]'));
    assert.ok(root.querySelector('slot[name="servers"]'));
    assert.ok(root.querySelector('slot[name="subtitles"]'));
    assert.ok(root.querySelector('slot[name="appearance"]'));

    const serversTab = root.querySelector('button[data-tab="servers"]');
    serversTab?.click();
    assert.equal(el.activeTab, 'servers');
    assert.ok(dispatched.some((e) => e.type === 'sbc-settings-tab-change'));

    const privTab = root.querySelector('button[data-tab="privacy"]');
    privTab?.click();
    const clearBtn = root.querySelector('button[data-privacy="clear-watch-history"]');
    clearBtn?.click();
    assert.ok(dispatched.some((e) => e.type === 'sbc-privacy-action'));
  });
});
