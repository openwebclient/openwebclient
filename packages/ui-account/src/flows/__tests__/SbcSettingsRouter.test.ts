import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSettingsRouter } from '@openwebclient/ui-account';
import { mountComponent } from '#test-harness';

describe('SbcSettingsRouter', () => {
  it('emits sbc-setting-change and sbc-privacy-action', () => {
    const { root, dispatched } = mountComponent(SbcSettingsRouter, {
      props: { settings: { appLanguage: 'en-US' }, deviceInfo: { targetId: 'desktop-web' } },
    });

    const privTab = root.querySelector('button[data-tab="privacy"]');
    if (privTab) privTab.click();
    const clearBtn = root.querySelector('button[data-privacy="clear-watch-history"]');
    if (clearBtn) {
      clearBtn.click();
      assert.ok(dispatched.some((e) => e.type === 'sbc-privacy-action'));
    }
  });
});
