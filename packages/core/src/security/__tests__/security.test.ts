import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canonicalJsonStringify,
  computeHmacSha256Hex,
  constantTimeHexEqual,
  findEmbeddedSecretPath,
  isSecretKeyName,
  isSecretStringValue,
  isSensitiveKey,
  redactSensitiveConfigFields,
  redactSensitiveValue,
} from '../index.ts';

describe('core/security', () => {
  it('detects and redacts sensitive keys, token strings, and debug values safely', () => {
    assert.equal(isSensitiveKey('accessToken'), true);
    assert.equal(isSensitiveKey('customPin', ['custom-pin']), true);
    assert.equal(isSecretKeyName('apiToken'), true);
    assert.equal(isSecretStringValue('ghp_1234567890abcdefghij123456'), true);

    assert.equal(findEmbeddedSecretPath({ nested: { emailPasswordAuth: true } }), null);
    assert.equal(findEmbeddedSecretPath({ nested: { apiToken: 'tok_123' } }), 'config.nested.apiToken');

    const redactedCfg = redactSensitiveConfigFields({ z: 1, apiToken: 'secret-val', flag: true });
    assert.equal(JSON.stringify(redactedCfg), '{"apiToken":"[REDACTED]","flag":true,"z":1}');

    const cyclic: { name: string; self?: unknown; authToken: string } = { name: 'ok', authToken: 'abc' };
    cyclic.self = cyclic;
    const redactedDebug = redactSensitiveValue(cyclic);
    assert.equal(Reflect.get(redactedDebug as object, 'authToken'), '[REDACTED]');
    assert.equal(Reflect.get(redactedDebug as object, 'self'), '[Circular]');
  });

  it('produces deterministic canonical JSON and constant-time HMAC-SHA256 digests', async () => {
    assert.equal(canonicalJsonStringify({ b: 2, a: { d: 4, c: 3 } }), '{"a":{"c":3,"d":4},"b":2}');
    const macA = await computeHmacSha256Hex('payload', 'key-1');
    const macB = await computeHmacSha256Hex('payload', 'key-1');
    assert.equal(macA.length, 64);
    assert.equal(constantTimeHexEqual(macA, macB), true);
    assert.equal(constantTimeHexEqual(macA, `${macB.slice(0, 63)}f`), false);
  });
});
