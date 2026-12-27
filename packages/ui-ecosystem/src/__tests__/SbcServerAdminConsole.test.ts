import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcServerAdminConsole } from '@openwebclient/ui-ecosystem/SbcServerAdminConsole';
import { mountComponent } from '#test-harness';

describe('SbcServerAdminConsole', () => {
  it('switches across all 8 admin console tabs and emits actions and hardware acceleration updates', () => {
    const { root, dispatched } = mountComponent(SbcServerAdminConsole, {
      props: {
        adminState: {
          serverName: 'HomeJF',
          users: [{ id: 'u1', name: 'Alice', isAdmin: true, disabled: false }],
          activeStreams: [{ sessionId: 's1', userName: 'Alice', title: 'Movie', playMethod: 'DirectPlay' }],
          hwAcceleration: 'vaapi',
          plugins: [{ id: 'p1', name: 'IntroSkipper', version: '1.0', installed: true }],
          scheduledTasks: [{ id: 't1', name: 'Scan', state: 'Idle' }],
          apiKeys: [{ appName: 'CLI', tokenPreview: 'abc...' }],
          logs: ['[INFO] Server ready'],
        },
      },
    });

    for (const tab of ['users', 'streams', 'transcoding', 'plugins', 'tasks', 'apikeys', 'logs', 'overview']) {
      root.querySelector(`button[data-tab="${tab}"]`)?.click();
      const opBtn = root.querySelector('button[data-op]');
      if (opBtn) opBtn.click();
      const hwSel = root.querySelector('#hw-accel');
      if (hwSel) {
        hwSel.value = 'nvenc';
        hwSel.dispatchEvent({ type: 'change', target: hwSel });
      }
    }

    assert.ok(dispatched.some((e) => e.detail['action'] === 'toggle-user'));
    assert.ok(dispatched.some((e) => e.detail['action'] === 'stop-stream'));
    assert.ok(dispatched.some((e) => e.detail['action'] === 'set-hw-accel' && e.detail['value'] === 'nvenc'));
    assert.ok(dispatched.some((e) => e.detail['action'] === 'uninstall-plugin'));
    assert.ok(dispatched.some((e) => e.detail['action'] === 'run-task'));
    assert.ok(dispatched.some((e) => e.detail['action'] === 'revoke-key'));
    assert.ok(dispatched.some((e) => e.detail['action'] === 'refresh-library'));
  });
});
