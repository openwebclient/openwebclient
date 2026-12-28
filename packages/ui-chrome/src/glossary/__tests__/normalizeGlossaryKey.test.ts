import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeGlossaryKey } from '../normalizeGlossaryKey.ts';

describe('glossary/normalizeGlossaryKey', () => {
  it('normalizes glossary lookup keys across punctuation and spacing', () => {
    assert.equal(normalizeGlossaryKey(' EME / CDM '), 'eme-cdm');
    assert.equal(normalizeGlossaryKey('ABAC'), 'abac');
    assert.equal(normalizeGlossaryKey('---'), '');
  });
});
