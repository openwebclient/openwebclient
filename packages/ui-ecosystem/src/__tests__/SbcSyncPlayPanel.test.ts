import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSyncPlayPanel } from '@openwebclient/ui-ecosystem/SbcSyncPlayPanel';
import { mountComponent } from '#test-harness';

describe('SbcSyncPlayPanel', () => {
  it('emits create, join, and leave actions across lobby and active states', () => {
    const lobby = mountComponent(SbcSyncPlayPanel, {
      props: {
        syncState: { supported: true, activeGroup: null, groups: [{ id: 'g-1', name: 'Room 1', members: ['A'] }] },
      },
    });
    lobby.root.querySelector('button[data-action="create"]')?.click();
    lobby.root.querySelector('button[data-action="join"]')?.click();
    assert.deepEqual(lobby.dispatched.map((e) => e.detail['action']), ['create', 'join']);

    const active = mountComponent(SbcSyncPlayPanel, {
      props: {
        syncState: { supported: true, activeGroup: { id: 'g-1', name: 'Room 1', state: 'playing', members: ['A'] }, groups: [] },
      },
    });
    active.root.querySelector('button[data-action="leave"]')?.click();
    assert.equal(active.dispatched[0]?.detail['action'], 'leave');
  });
});
