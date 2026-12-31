import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GLOSSARY_AUDIT_REASON } from '../glossaryEnums.ts';

describe('glossaryEnums', () => {
  it('freezes GLOSSARY_AUDIT_REASON values', () => {
    assert.equal(Object.isFrozen(GLOSSARY_AUDIT_REASON), true);
    assert.equal(GLOSSARY_AUDIT_REASON.MISSING, 'missing');
    assert.equal(GLOSSARY_AUDIT_REASON.EMPTY_DEFINITION, 'empty-definition');
  });
});
