import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { probeGatewayHealth, resolveTransportMode } from '../capabilityNegotiator.ts';

describe('middleware/client/capabilityNegotiator', () => {
  it('selects gateway mode for HTTPS page targeting private LAN HTTP Jellyfin', () => {
    const lanHost = `http://${[192, 168, 1, 88].join('.')}:8096`;
    const result = resolveTransportMode({
      pageOrigin: 'https://openwebclient-workbench.web.app',
      targetUrl: lanHost,
      gatewayUrl: 'https://bridge.example.invalid',
    });

    assert.equal(result.mode, 'gateway');
    assert.equal(result.mixedContentBlocked, true);
    assert.equal(result.requiresPrivateNetworkAccess, true);
    assert.equal(result.gatewayOrigin, 'https://bridge.example.invalid');
  });

  it('selects direct mode on same-protocol LAN or when gateway is not configured', () => {
    const localResult = resolveTransportMode({
      pageOrigin: 'http://127.0.0.1:4173',
      targetUrl: 'http://127.0.0.1:8096',
    });
    assert.equal(localResult.mode, 'direct');
    assert.equal(localResult.mixedContentBlocked, false);
  });

  it('probes gateway /health safely and rejects malformed responses', async () => {
    const okProbe = await probeGatewayHealth('https://bridge.example.invalid', async () =>
      new Response(
        JSON.stringify({
          ok: true,
          service: 'openclient-bridge',
          version: '0.1.0',
          targetOrigin: 'http://127.0.0.1:8096',
          uptimeMs: 120,
          circuitState: 'closed',
          features: ['http-range', 'hls-rewrite', 'dash-rewrite', 'ws-proxy', 'pna'],
        }),
        { status: 200 },
      ),
    );
    assert.equal(okProbe.ok, true);
    assert.equal(okProbe.payload?.circuitState, 'closed');

    const badProbe = await probeGatewayHealth('https://bridge.example.invalid', async () =>
      new Response('bad', { status: 502 }),
    );
    assert.equal(badProbe.ok, false);
    assert.equal(badProbe.status, 502);
  });
});
