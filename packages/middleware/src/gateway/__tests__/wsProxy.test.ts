import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import net from 'node:net';
import { describe, it } from 'node:test';
import { startGatewayServer } from '../createGatewayServer.ts';

function encodeTextFrame(text: string): Buffer {
  const payload = Buffer.from(text, 'utf8');
  if (payload.length > 125) throw new Error('Test helper supports short frames only');
  return Buffer.concat([Buffer.from([0x81, payload.length]), payload]);
}

function decodeTextFrame(frame: Buffer): string {
  const len = (frame[1] ?? 0) & 0x7f;
  const masked = ((frame[1] ?? 0) & 0x80) !== 0;
  let offset = 2;
  if (masked) {
    const mask = frame.subarray(offset, offset + 4);
    offset += 4;
    const out = Buffer.alloc(len);
    for (let i = 0; i < len; i += 1) {
      out[i] = (frame[offset + i] ?? 0) ^ (mask[i % 4] ?? 0);
    }
    return out.toString('utf8');
  }
  return frame.subarray(offset, offset + len).toString('utf8');
}

describe('middleware/gateway/wsProxy', () => {
  it('tunnels WebSocket upgrade handshakes and bidirectional RFC 6455 frames', async () => {
    const upstream = http.createServer();
    let seenPath = '';
    let seenToken = '';

    upstream.on('upgrade', (req, socket) => {
      seenPath = req.url ?? '';
      seenToken = typeof req.headers['x-mediabrowser-token'] === 'string' ? req.headers['x-mediabrowser-token'] : '';
      const key = typeof req.headers['sec-websocket-key'] === 'string' ? req.headers['sec-websocket-key'] : '';
      const accept = crypto
        .createHash('sha1')
        .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
        .digest('base64');

      socket.write(
        [
          'HTTP/1.1 101 Switching Protocols',
          'Upgrade: websocket',
          'Connection: Upgrade',
          `Sec-WebSocket-Accept: ${accept}`,
          '',
          '',
        ].join('\r\n'),
      );

      socket.on('data', (chunk: Buffer) => {
        const msg = decodeTextFrame(chunk);
        socket.write(encodeTextFrame(`echo:${msg}`));
      });
      socket.on('end', () => socket.end());
      socket.on('error', () => socket.destroy());
    });

    await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', () => resolve()));
    const uAddr = upstream.address();
    const uPort = uAddr && typeof uAddr === 'object' ? uAddr.port : 0;

    const gateway = await startGatewayServer({
      targetOrigin: `http://127.0.0.1:${uPort}`,
      allowedOrigins: ['https://app.example.invalid'],
      port: 0,
      host: '127.0.0.1',
    });

    try {
      const reply = await new Promise<string>((resolve, reject) => {
        const client = net.connect({ host: '127.0.0.1', port: gateway.port }, () => {
          const key = crypto.randomBytes(16).toString('base64');
          client.write(
            [
              `GET /socket?deviceId=tv-1 HTTP/1.1`,
              `Host: 127.0.0.1:${gateway.port}`,
              'Origin: https://app.example.invalid',
              'Upgrade: websocket',
              'Connection: Upgrade',
              `Sec-WebSocket-Key: ${key}`,
              'Sec-WebSocket-Version: 13',
              'X-MediaBrowser-Token: ws-token-1',
              '',
              '',
            ].join('\r\n'),
          );
        });

        let upgraded = false;
        client.on('data', (buf: Buffer) => {
          if (!upgraded) {
            const text = buf.toString('utf8');
            if (!text.includes('101 Switching Protocols')) {
              reject(new Error(`Unexpected handshake: ${text}`));
              client.destroy();
              return;
            }
            upgraded = true;
            client.write(encodeTextFrame('KeepAlive'));
            return;
          }
          const echoed = decodeTextFrame(buf);
          client.destroy();
          resolve(echoed);
        });
        client.on('error', reject);
      });

      assert.equal(reply, 'echo:KeepAlive');
      assert.equal(seenPath, '/socket?deviceId=tv-1');
      assert.equal(seenToken, 'ws-token-1');
    } finally {
      gateway.server.closeAllConnections?.();
      upstream.closeAllConnections?.();
      await gateway.close();
      await new Promise<void>((resolve) => upstream.close(() => resolve()));
    }
  });
});
