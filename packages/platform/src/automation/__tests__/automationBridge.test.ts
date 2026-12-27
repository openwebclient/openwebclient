import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { installAutomationBridge } from '#src/automation/automationBridge';

describe('installAutomationBridge', () => {
  it('exposes diagnostics snapshot on runtimeGlobal and removes it on uninstall', () => {
    const host: Record<string, unknown> = {};
    const disabled = installAutomationBridge({
      enabled: false,
      runtimeGlobal: host,
      target: {
        getRoute: () => '/',
        getFocusedId: () => null,
        getPlaybackMetrics: () => ({}),
        getFeatureFlags: () => ({}),
        dispatchRemoteKey: () => null,
      },
    });
    assert.equal(disabled.api, null);
    disabled.uninstall();

    const installed = installAutomationBridge({
      runtimeGlobal: host,
      target: {
        getRoute: () => '/watch/1',
        getFocusedId: () => 'btn-play',
        getPlaybackMetrics: () => ({ bitrateKbps: 5000 }),
        getFeatureFlags: () => ({ hdr: true }),
        dispatchRemoteKey: (k, c) => `${k}:${c}`,
      },
    });
    assert.ok(installed.api);
    assert.equal(installed.api.getRoute(), '/watch/1');
    assert.equal(installed.api.getFocusedId(), 'btn-play');
    assert.deepEqual(installed.api.getPlaybackMetrics(), { bitrateKbps: 5000 });
    assert.deepEqual(installed.api.getFeatureFlags(), { hdr: true });
    assert.equal(installed.api.dispatchRemoteKey('Enter', 13), 'Enter:13');
    assert.equal(installed.api.getDiagnosticsSnapshot()['route'], '/watch/1');
    installed.uninstall();
    assert.equal(host['__OPENCLIENT_AUTOMATION__'], undefined);
  });
});
