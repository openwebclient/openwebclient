import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { describe, it } from 'node:test';
import {
  canonicalJsonStringify,
  computeHmacSha256Hex,
  constantTimeHexEqual,
  signCanonicalJsonHex,
  verifyHmacSha256Hex,
} from '#web-security/canonicalCrypto';
import * as webSecurityBarrel from '#web-security/index';

describe('web-security/canonicalCrypto', () => {
  it('produces deterministic canonical JSON and rejects circular structures', () => {
    assert.equal(
      canonicalJsonStringify({ z: 1, a: { d: 4, c: 3 }, b: [1, undefined, () => 2, Symbol('x'), 3] }),
      '{"a":{"c":3,"d":4},"b":[1,null,null,null,3],"z":1}',
    );
    const shared = { ok: true };
    assert.equal(canonicalJsonStringify({ second: shared, first: shared }), '{"first":{"ok":true},"second":{"ok":true}}');

    const cyclicObj: Record<string, unknown> = {};
    cyclicObj['self'] = cyclicObj;
    assert.throws(() => canonicalJsonStringify(cyclicObj), TypeError);

    const cyclicArr: unknown[] = [];
    cyclicArr.push(cyclicArr);
    assert.throws(() => canonicalJsonStringify(cyclicArr), TypeError);
  });

  it('matches Node crypto HMAC-SHA256 for canonical JSON payloads and verifies in constant time', async () => {
    const payloadA = { z: 'last', a: { y: 2, x: 1 }, tags: ['edge', 'agent'] };
    const payloadB = { tags: ['edge', 'agent'], a: { x: 1, y: 2 }, z: 'last' };
    const secret = 'super-secret-hmac-key';

    const webCryptoHex = await signCanonicalJsonHex(payloadA, secret);
    const webCryptoHexB = await signCanonicalJsonHex(payloadB, secret);
    const nodeHex = createHmac('sha256', secret).update(canonicalJsonStringify(payloadA)).digest('hex');

    assert.equal(webCryptoHex.length, 64);
    assert.equal(webCryptoHex, nodeHex);
    assert.equal(constantTimeHexEqual(webCryptoHex, webCryptoHexB), true);
    assert.equal(await verifyHmacSha256Hex(canonicalJsonStringify(payloadB), secret, nodeHex.toUpperCase()), true);
    assert.equal(await verifyHmacSha256Hex('tampered', secret, nodeHex), false);
    assert.equal(constantTimeHexEqual('', ''), false);
    assert.equal(constantTimeHexEqual(webCryptoHex, `${webCryptoHex.slice(0, 63)}0`), false);
  });

  it('rejects empty secret keys and empty signatures for HMAC-SHA256', async () => {
    await assert.rejects(() => computeHmacSha256Hex('payload', ''), /non-empty/);
    assert.equal(await verifyHmacSha256Hex('payload', 'key', ''), false);
    assert.equal(typeof webSecurityBarrel.redactSensitiveValue, 'function');
    assert.equal(typeof webSecurityBarrel.canonicalJsonStringify, 'function');
  });
});
