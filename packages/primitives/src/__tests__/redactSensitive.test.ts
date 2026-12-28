import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  findEmbeddedSecretPath,
  isSecretKeyName,
  isSecretStringValue,
  isSensitiveKey,
  redactSensitiveConfigFields,
  redactSensitiveValue,
} from '../redactSensitive.ts';

describe('primitives/redactSensitive', () => {
  it('detects sensitive keys, token prefixes, and redacts deeply', () => {
    assert.equal(isSensitiveKey('apiToken'), true);
    assert.equal(isSecretKeyName('password'), true);
    assert.equal(isSecretStringValue('Bearer abcdefghijklm'), true);

    const payload = { apiKey: 'secret-value', nested: { safe: 'ok', authHeader: 'token-123' } };
    assert.equal(findEmbeddedSecretPath(payload), 'config.apiKey');

    const redacted = redactSensitiveValue(payload);
    assert.equal(Reflect.get(Object(redacted), 'apiKey'), '[REDACTED]');

    const cfgRedacted = redactSensitiveConfigFields({ a: 1, token: 'tok' });
    assert.equal(Reflect.get(Object(cfgRedacted), 'token'), '[REDACTED]');
    assert.equal(Reflect.get(Object(cfgRedacted), 'a'), 1);
  });
});
