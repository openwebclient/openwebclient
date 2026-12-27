import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcProfileCustomization } from '../SbcProfileCustomization.ts';
import { mountComponent } from '#test-harness';

describe('SbcProfileCustomization', () => {
  it('supports customize save, welcome-complete, and downgrade-prune actions', () => {
    const { el, root, dispatched } = mountComponent(SbcProfileCustomization, {
      props: {
        config: { mode: 'customize', profileId: 'p-1', profileName: 'Dev', avatarId: 'avatar-nova' },
      },
    });

    root.querySelector('button[data-action="save"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-profile-customize');
    assert.equal(dispatched[0]?.detail['action'], 'save');
    assert.equal(dispatched[0]?.detail['avatarId'], 'avatar-nova');

    el.config = { mode: 'welcome', profileId: 'p-1', profileName: 'Dev' };
    root.querySelector('button[data-action="continue-welcome"]')?.click();
    assert.equal(dispatched[1]?.detail['action'], 'welcome-complete');

    el.config = {
      mode: 'downgrade',
      maxAllowedProfiles: 1,
      profiles: [
        { id: 'p-main', name: 'Main', isPrimary: true },
        { id: 'p-extra', name: 'Extra' },
      ],
    };
    root.querySelector('button[data-prune="p-extra"]')?.click();
    assert.equal(dispatched[2]?.detail['action'], 'downgrade-prune');
    assert.equal(dispatched[2]?.detail['profileId'], 'p-extra');
  });
});
