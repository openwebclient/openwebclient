import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createServerSwitchController } from '../serverSwitchController.ts';

describe('workbench/features/servers/serverSwitchController', () => {
  it('validates custom servers, triggers flavor switch, and probes gateway /health', async () => {
    const notifications: string[] = [];
    const flavors: string[] = [];
    let stateChanges = 0;

    const controller = createServerSwitchController({
      storage: null,
      pageOrigin: 'https://openwebclient-workbench.web.app',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            ok: true,
            service: 'openclient-bridge',
            version: '0.1.0',
            targetOrigin: 'http://127.0.0.1:8096',
            uptimeMs: 50,
            circuitState: 'closed',
            features: ['http-range', 'hls-rewrite', 'dash-rewrite', 'ws-proxy', 'pna'],
          }),
          { status: 200 },
        ),
      onNotify: (msg) => notifications.push(msg),
      onFlavorSwitch: (flavor) => {
        flavors.push(flavor);
      },
      onStateChange: () => {
        stateChanges += 1;
      },
    });

    const bad = await controller.saveCustomServer({
      name: 'Invalid',
      targetUrl: 'not-a-url',
      flavor: 'jellyfin',
    });
    assert.equal(bad.ok, false);

    const saved = await controller.saveCustomServer({
      name: 'Studio OTT',
      targetUrl: 'http://127.0.0.1:8096',
      gatewayUrl: 'https://bridge.example.invalid',
      flavor: 'ott',
    });
    assert.equal(saved.ok, true);
    assert.deepEqual(flavors, ['ott']);
    assert.match(controller.getSummary(), /Studio OTT \(gateway\)/);

    const probe = await controller.probeActiveGateway();
    assert.equal(probe.ok, true);
    assert.match(controller.getProbeStatus(), /Gateway healthy/);
    assert.ok(notifications.length >= 1);
    assert.ok(stateChanges >= 2);
  });
});
