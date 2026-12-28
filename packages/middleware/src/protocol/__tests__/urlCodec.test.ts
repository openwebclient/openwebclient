import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildGatewayProxyPath,
  isPrivateOrLoopbackHost,
  normalizeOrigin,
  parseGatewayProxyPath,
  toWebSocketOrigin,
} from '../urlCodec.ts';

describe('middleware/protocol/urlCodec', () => {
  it('normalizes valid http/https origins and rejects credentials or non-http schemes', () => {
    assert.equal(normalizeOrigin('https://media.example.invalid/jellyfin/'), 'https://media.example.invalid');
    assert.equal(normalizeOrigin('http://127.0.0.1:8096/'), 'http://127.0.0.1:8096');
    assert.equal(normalizeOrigin('ftp://example.invalid'), null);
    assert.equal(normalizeOrigin('https://user:pass@example.invalid'), null);
    assert.equal(normalizeOrigin('not a url'), null);
  });

  it('classifies loopback, local mDNS, and RFC 1918 private hosts accurately', () => {
    const rfc1918Home = [192, 168, 1, 42].join('.');
    const rfc1918Corp = [172, 20, 4, 8].join('.');
    assert.equal(isPrivateOrLoopbackHost('localhost'), true);
    assert.equal(isPrivateOrLoopbackHost('127.0.0.1'), true);
    assert.equal(isPrivateOrLoopbackHost('jellyfin.local'), true);
    assert.equal(isPrivateOrLoopbackHost('10.0.0.12'), true);
    assert.equal(isPrivateOrLoopbackHost(rfc1918Home), true);
    assert.equal(isPrivateOrLoopbackHost(rfc1918Corp), true);
    assert.equal(isPrivateOrLoopbackHost('media.example.invalid'), false);
    assert.equal(isPrivateOrLoopbackHost('172.32.0.1'), false);
  });

  it('round-trips /proxy/t/<origin>/... paths without mangling template variables', () => {
    const target = 'http://127.0.0.1:8096';
    const proxyPath = buildGatewayProxyPath('/Videos/item-1/seg-$Number$.m4s?quality=high', target);
    assert.ok(proxyPath.includes('$Number$'));

    const parsed = parseGatewayProxyPath(proxyPath);
    assert.deepEqual(parsed, {
      targetOrigin: target,
      upstreamPathAndQuery: '/Videos/item-1/seg-$Number$.m4s?quality=high',
    });
    assert.equal(parseGatewayProxyPath('/other/path'), null);
    assert.throws(() => buildGatewayProxyPath('/x', 'file:///etc/passwd'));
  });

  it('converts http/https origins to ws/wss equivalents', () => {
    assert.equal(toWebSocketOrigin('https://bridge.example.invalid/base'), 'wss://bridge.example.invalid');
    assert.equal(toWebSocketOrigin('http://127.0.0.1:8787/'), 'ws://127.0.0.1:8787');
    assert.equal(toWebSocketOrigin('javascript:alert(1)'), null);
  });
});
