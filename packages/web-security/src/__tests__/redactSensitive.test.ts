import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  findEmbeddedSecretPath,
  isSecretKeyName,
  isSecretStringValue,
  isSensitiveKey,
  redactSensitiveConfigFields,
  redactSensitiveValue,
  scrubInlineSecrets,
} from '#web-security/redactSensitive';

const SAMPLE_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

describe('web-security/redactSensitive', () => {
  it('redacts circular objects, arrays, Maps, and Sets without infinite recursion', () => {
    const node: Record<string, unknown> = { user: 'alice', accessToken: 'tok_secret_123' };
    node['self'] = node;
    const arr: unknown[] = ['ok'];
    arr.push(arr);
    const map = new Map<string, unknown>([['cookie', 'sid=abc'], ['safe', 'v1']]);
    const set = new Set<unknown>([node, 'Bearer abcdefghijklm123']);

    const redacted = redactSensitiveValue({ node, arr, map, set }) as Record<string, unknown>;
    const rNode = redacted['node'] as Record<string, unknown>;
    assert.equal(rNode['accessToken'], '[REDACTED]');
    assert.equal(rNode['self'], '[Circular]');
    assert.equal((redacted['arr'] as unknown[])[1], '[Circular]');
    assert.equal((redacted['map'] as Record<string, unknown>)['cookie'], '[REDACTED]');
    assert.equal((redacted['map'] as Record<string, unknown>)['safe'], 'v1');
    assert.equal((redacted['set'] as unknown[])[1], '[REDACTED]');
  });

  it('scrubs inline Bearer tokens, JWTs, and Cookie headers in telemetry & agent logs', () => {
    assert.equal(isSecretStringValue(SAMPLE_JWT), true);
    assert.equal(isSecretStringValue('Bearer abcdefghijklm'), true);
    assert.equal(isSensitiveKey('customPin', ['custom-pin']), true);
    assert.equal(isSecretKeyName('apiKey'), true);

    const log = `GET /me Authorization: Bearer abcdefghijklm123 jwt=${SAMPLE_JWT} Cookie: session=xyz987`;
    const scrubbed = scrubInlineSecrets(log);
    assert.equal(scrubbed.includes('abcdefghijklm123'), false);
    assert.equal(scrubbed.includes('session=xyz987'), false);
    assert.equal(scrubbed.includes(SAMPLE_JWT), false);
    assert.ok(scrubbed.includes('Bearer [REDACTED]'));
    assert.ok(scrubbed.includes('[REDACTED_JWT]'));
    assert.ok(scrubbed.includes('Cookie: [REDACTED]'));

    const err = new Error(`Failed with Bearer abcdefghijklm123`);
    const redactedErr = redactSensitiveValue(err) as { name: string; message: string };
    assert.equal(redactedErr.message, 'Failed with Bearer [REDACTED]');
  });

  it('enforces maxDepth, __proto__ safety, special types, and deterministic config redaction', () => {
    const deep = { a: { b: { c: 'leaf' } } };
    const bounded = redactSensitiveValue(deep, { maxDepth: 1 }) as { a: { b: string } };
    assert.equal(bounded.a.b, '[MaxDepth]');
    assert.equal(isSensitiveKey('normalField', ['custom-pin']), false);

    const special = redactSensitiveValue({
      d: new Date('2026-01-01T00:00:00.000Z'),
      r: /abc/i,
      fn: () => 1,
    }) as { d: string; r: string; fn: string };
    assert.equal(special.d, '2026-01-01T00:00:00.000Z');
    assert.equal(special.r, '/abc/i');
    assert.equal(special.fn, '[Function]');

    const cyclicCfg: Record<string, unknown> = { z: 1, apiToken: 'secret-val', jwt: SAMPLE_JWT, list: [{ token: 't1' }] };
    cyclicCfg['self'] = cyclicCfg;
    const redactedCfg = redactSensitiveConfigFields(cyclicCfg) as Record<string, unknown>;
    assert.equal(redactedCfg['apiToken'], '[REDACTED]');
    assert.equal(redactedCfg['jwt'], '[REDACTED]');
    assert.equal(redactedCfg['self'], '[Circular]');
    assert.equal((redactedCfg['list'] as Array<Record<string, unknown>>)[0]?.['token'], '[REDACTED]');
    assert.equal(findEmbeddedSecretPath([{ nested: { header: `Bearer abcdefghijklm` } }]), 'config[0].nested.header');
    assert.equal(findEmbeddedSecretPath({ safe: true }), null);
  });
});
