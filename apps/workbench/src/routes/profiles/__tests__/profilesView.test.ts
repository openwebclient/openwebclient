import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SbcProfileSwitcher } from '#src/index.js';
import { asDomDouble } from '#test-harness';
import type { WorkbenchViewRenderContext } from '../../../shared/index.ts';
import { renderProfilesView } from '../profilesView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

type BackendSnapshot = NonNullable<WorkbenchViewRenderContext['activeBackend']>;

describe('workbench/views/profilesView', () => {
  it('assigns active backend household profiles to <sbc-profile-switcher>', () => {
    const profilesEl = asDomDouble<SbcProfileSwitcher>({ profiles: [] });
    const profiles = [{ id: 'p1', name: 'Brad', role: 'admin', isKid: false }];
    const activeBackend = asDomDouble<BackendSnapshot>({ profiles });

    renderProfilesView(
      createViewTestContext({
        route: '/profiles',
        activeBackend,
        els: { profilesEl },
      }),
    );

    assert.deepEqual(profilesEl.profiles, profiles);
  });
});
