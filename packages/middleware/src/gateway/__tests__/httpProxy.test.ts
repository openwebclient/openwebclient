import assert from 'node:assert/strict';
import http from 'node:http';
import { describe, it } from 'node:test';
import zlib from 'node:zlib';
import { startGatewayServer } from '../createGatewayServer.ts';

async function startUpstreamStub(handler: http.RequestListener): Promise<{
  readonly origin: string;
  readonly close: () => Promise<void>;
}> {
  const srv = http.createServer(handler);
  await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', () => resolve()));
  const addr = srv.address();
  const port = addr && typeof addr === 'object' ? addr.port : 0;
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => srv.close(() => resolve())),
  };
}

describe('middleware/gateway/httpProxy', () => {
  it('handles OPTIONS PNA preflight, /health, auth headers, 206 Range streaming, HLS rewrite, and SSRF 403', async () => {
    const sampleVideo = Buffer.from('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    const seenAuth: string[] = [];

    const upstream = await startUpstreamStub((req, res) => {
      const auth = req.headers['x-emby-authorization'];
      if (typeof auth === 'string') seenAuth.push(auth);

      if (req.url === '/Videos/demo/stream.mp4') {
        const range = req.headers.range;
        if (range === 'bytes=4-9') {
          const slice = sampleVideo.subarray(4, 10);
          res.writeHead(206, {
            'content-type': 'video/mp4',
            'content-range': `bytes 4-9/${sampleVideo.length}`,
            'accept-ranges': 'bytes',
            'content-length': String(slice.length),
          });
          res.end(slice);
          return;
        }
        res.writeHead(200, { 'content-type': 'video/mp4', 'accept-ranges': 'bytes' });
        res.end(sampleVideo);
        return;
      }

      if (req.url === '/Videos/demo/master.m3u8') {
        res.writeHead(200, { 'content-type': 'application/vnd.apple.mpegurl' });
        res.end('#EXTM3U\n#EXTINF:2.0,\nseg-0.ts\n');
        return;
      }

      res.writeHead(404);
      res.end('not found');
    });

    const gateway = await startGatewayServer({
      targetOrigin: upstream.origin,
      allowedOrigins: ['https://workbench.example.invalid'],
      port: 0,
      host: '127.0.0.1',
      circuitBreaker: { failureThreshold: 2, openDurationMs: 5000 },
    });

    try {
      // 1. OPTIONS preflight with Chrome Private Network Access header
      const preflight = await fetch(`${gateway.baseUrl}/Videos/demo/stream.mp4`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://workbench.example.invalid',
          'Access-Control-Request-Private-Network': 'true',
        },
      });
      assert.equal(preflight.status, 204);
      assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://workbench.example.invalid');
      assert.equal(preflight.headers.get('access-control-allow-private-network'), 'true');

      // 2. Health endpoint
      const healthRes = await fetch(`${gateway.baseUrl}/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = await healthRes.json();
      assert.equal(healthJson.ok, true);
      assert.equal(healthJson.service, 'openclient-bridge');

      // 3. HTTP 206 Range + Auth header passthrough
      const rangeRes = await fetch(`${gateway.baseUrl}/Videos/demo/stream.mp4`, {
        headers: {
          Origin: 'https://workbench.example.invalid',
          Range: 'bytes=4-9',
          'X-Emby-Authorization': 'MediaBrowser Token="tok-123"',
        },
      });
      assert.equal(rangeRes.status, 206);
      assert.equal(rangeRes.headers.get('content-range'), `bytes 4-9/${sampleVideo.length}`);
      assert.equal(rangeRes.headers.get('accept-ranges'), 'bytes');
      assert.equal(await rangeRes.text(), '456789');
      assert.deepEqual(seenAuth, ['MediaBrowser Token="tok-123"']);

      // 4. HLS manifest rewriting
      const hlsRes = await fetch(`${gateway.baseUrl}/Videos/demo/master.m3u8`);
      assert.equal(hlsRes.status, 200);
      const hlsBody = await hlsRes.text();
      assert.ok(hlsBody.includes(`${gateway.baseUrl}/proxy/t/${encodeURIComponent(upstream.origin)}/Videos/demo/seg-0.ts`));

      // 5. Disallowed CORS Origin -> 403
      const forbiddenOrigin = await fetch(`${gateway.baseUrl}/health`, {
        headers: { Origin: 'https://attacker.example.invalid' },
      });
      assert.equal(forbiddenOrigin.status, 403);

      // 6. SSRF target override -> 403
      const ssrf = await fetch(`${gateway.baseUrl}/proxy?target=http://127.0.0.1:1&path=/secret`);
      assert.equal(ssrf.status, 403);
    } finally {
      await gateway.close();
      await upstream.close();
    }
  });

  it('opens the circuit breaker on repeated 5xx upstream failures and fails fast with 503', async () => {
    const upstream = await startUpstreamStub((_req, res) => {
      res.writeHead(503);
      res.end('down');
    });

    const gateway = await startGatewayServer({
      targetOrigin: upstream.origin,
      port: 0,
      host: '127.0.0.1',
      retryAttempts: 0,
      circuitBreaker: { failureThreshold: 2, openDurationMs: 60_000 },
    });

    try {
      const first = await fetch(`${gateway.baseUrl}/System/Info/Public`);
      assert.equal(first.status, 503);
      const second = await fetch(`${gateway.baseUrl}/System/Info/Public`);
      assert.equal(second.status, 503);

      const third = await fetch(`${gateway.baseUrl}/System/Info/Public`);
      assert.equal(third.status, 503);
      const envelope = await third.json();
      assert.equal(envelope.error.code, 'CIRCUIT_OPEN');
    } finally {
      await gateway.close();
      await upstream.close();
    }
  });

  it('preserves Content-Encoding on proxied JSON and decompresses gzipped rewritten manifests', async () => {
    const infoPayload = { ServerName: 'LAN Jellyfin', Version: '10.10.7' };
    const upstream = await startUpstreamStub((req, res) => {
      if (req.url === '/System/Info/Public') {
        const acceptEncoding = String(req.headers['accept-encoding'] ?? '');
        assert.ok(acceptEncoding.includes('gzip'));
        const compressed = zlib.gzipSync(JSON.stringify(infoPayload));
        res.writeHead(200, {
          'content-type': 'application/json; charset=utf-8',
          'content-encoding': 'gzip',
          vary: 'Accept-Encoding',
          'content-length': String(compressed.length),
        });
        res.end(compressed);
        return;
      }

      if (req.url === '/Videos/demo/manifest') {
        const compressed = zlib.gzipSync('#EXTM3U\n#EXTINF:2.0,\nseg-0.ts\n');
        res.writeHead(200, {
          'content-type': 'application/vnd.apple.mpegurl',
          'content-encoding': 'gzip',
          vary: 'Accept-Encoding',
          'content-length': String(compressed.length),
        });
        res.end(compressed);
        return;
      }

      res.writeHead(404);
      res.end('not found');
    });

    const gateway = await startGatewayServer({
      targetOrigin: upstream.origin,
      allowedOrigins: ['https://workbench.example.invalid'],
      port: 0,
      host: '127.0.0.1',
    });

    try {
      const jsonRes = await fetch(`${gateway.baseUrl}/System/Info/Public`, {
        headers: {
          Origin: 'https://workbench.example.invalid',
          'Accept-Encoding': 'gzip, br',
        },
      });
      assert.equal(jsonRes.status, 200);
      assert.deepEqual(await jsonRes.json(), infoPayload);

      const rawHeaders = await new Promise<http.IncomingHttpHeaders>((resolve, reject) => {
        const rawReq = http.get(
          `${gateway.baseUrl}/System/Info/Public`,
          { headers: { 'Accept-Encoding': 'gzip, br' } },
          (rawRes) => {
            rawRes.resume();
            rawRes.on('end', () => resolve(rawRes.headers));
          },
        );
        rawReq.on('error', reject);
      });
      assert.equal(rawHeaders['content-encoding'], 'gzip');
      assert.equal(rawHeaders.vary, 'Accept-Encoding');

      const manifestRes = await fetch(`${gateway.baseUrl}/Videos/demo/manifest`, {
        headers: { 'Accept-Encoding': 'gzip' },
      });
      assert.equal(manifestRes.status, 200);
      const rawManifestHeaders = await new Promise<http.IncomingHttpHeaders>((resolve, reject) => {
        const rawReq = http.get(
          `${gateway.baseUrl}/Videos/demo/manifest`,
          { headers: { 'Accept-Encoding': 'gzip' } },
          (rawRes) => {
            rawRes.resume();
            rawRes.on('end', () => resolve(rawRes.headers));
          },
        );
        rawReq.on('error', reject);
      });
      assert.equal(rawManifestHeaders['content-encoding'], undefined);
      const manifestBody = await manifestRes.text();
      assert.ok(
        manifestBody.includes(`${gateway.baseUrl}/proxy/t/${encodeURIComponent(upstream.origin)}/Videos/demo/seg-0.ts`),
      );
    } finally {
      await gateway.close();
      await upstream.close();
    }
  });
});
