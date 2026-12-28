import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createMiddlewareClient } from '../middlewareClient.ts';

describe('middleware/client/middlewareClient', () => {
  it('routes REST, stream, and WebSocket URLs through gateway when mixed content requires it', async () => {
    const requested: Array<{ url: string; targetHeader: string | null; authHeader: string | null }> = [];
    const lanUrl = `http://${[192, 168, 1, 15].join('.')}:8096`;

    const client = createMiddlewareClient({
      pageOrigin: 'https://openwebclient-workbench.web.app',
      targetUrl: lanUrl,
      gatewayUrl: 'https://bridge.example.invalid',
      authHeaders: { 'X-Emby-Authorization': 'MediaBrowser Token="t-1"' },
      fetchImpl: async (input, init) => {
        const headers = new Headers(init?.headers);
        requested.push({
          url: input,
          targetHeader: headers.get('x-openclient-target'),
          authHeader: headers.get('x-emby-authorization'),
        });
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      },
    });

    assert.equal(client.getNegotiation().mode, 'gateway');
    const enc = encodeURIComponent(lanUrl);
    assert.equal(
      client.buildStreamUrl('/Videos/abc/master.m3u8?Static=false'),
      `https://bridge.example.invalid/proxy/t/${enc}/Videos/abc/master.m3u8?Static=false`,
    );
    assert.equal(
      client.buildSocketUrl('/socket', { deviceId: 'tv-1' }),
      `wss://bridge.example.invalid/proxy/t/${enc}/socket?deviceId=tv-1`,
    );

    const res = await client.request('/System/Info/Public');
    assert.equal(res.status, 200);
    assert.deepEqual(requested, [
      {
        url: `https://bridge.example.invalid/proxy/t/${enc}/System/Info/Public`,
        targetHeader: lanUrl,
        authHeader: 'MediaBrowser Token="t-1"',
      },
    ]);

    client.setTarget({ targetUrl: 'https://public-jf.example.invalid', gatewayUrl: null, preferGateway: false });
    assert.equal(client.getNegotiation().mode, 'direct');
    assert.equal(client.buildSocketUrl('/socket'), 'wss://public-jf.example.invalid/socket');
  });
});
