import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcPersonaLens } from '@openwebclient/ui-chrome';
import { mountComponent } from '#test-harness';
import { mountRolePerspectiveSwitcher, type RolePerspectiveId } from '../rolePerspectivePanel.ts';

describe('workbench/rolePerspectivePanel', () => {
  it('binds SbcPersonaLens tabs and handles headless controller selection', () => {
    const { el, root } = mountComponent(SbcPersonaLens);
    const seen: RolePerspectiveId[] = [];
    const ctrl = mountRolePerspectiveSwitcher(el, {
      initialRole: 'designer',
      onSelectRole: (id) => seen.push(id),
    });

    assert.equal(ctrl.getActiveRole(), 'designer');
    root.querySelector('button[data-role-tab="staff"]')?.click();
    assert.equal(ctrl.getActiveRole(), 'staff');
    assert.deepEqual(seen, ['staff']);
    el.disconnectedCallback();

    const headless = mountRolePerspectiveSwitcher(null);
    assert.equal(headless.selectRole('cto'), true);
    assert.equal(headless.selectRole('cto'), false);
    assert.equal(headless.getActiveRole(), 'cto');
  });
});
