import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { auditGlossaryBindings, bindGlossaryTooltips, getGlossaryDictionary, lookupGlossaryEntry } from '../bindGlossaryTooltips.ts';

describe('bindGlossaryTooltips', () => {
  it('registers dictionary, binds nodes, and audits missing or empty definitions', () => {
    const boundAttrs = new Map<string, string>();
    const okNode = {
      getAttribute: (k: string) => (k === 'data-glossary-term' ? 'abac' : null),
      setAttribute: (k: string, v: string) => { boundAttrs.set(k, v); },
      textContent: 'ABAC',
      dictionary: null,
    };
    const missingNode = {
      getAttribute: (k: string) => (k === 'term' ? 'unknown-term' : null),
      textContent: 'Unknown',
    };

    const dict = { abac: { term: 'ABAC', definition: 'Attribute-based access control.' } };
    const count = bindGlossaryTooltips({ querySelectorAll: () => [okNode] }, dict, { autoAnnotate: false });
    assert.equal(count, 1);
    assert.equal(getGlossaryDictionary()['abac']?.term, 'ABAC');
    assert.equal(lookupGlossaryEntry('abac')?.term, 'ABAC');
    assert.ok(boundAttrs.get('title')?.includes('Attribute-based access control.'));

    const passReport = auditGlossaryBindings({ querySelectorAll: () => [okNode] }, dict);
    assert.equal(passReport.passed, true);

    const failReport = auditGlossaryBindings({ querySelectorAll: () => [okNode, missingNode] }, dict);
    assert.equal(failReport.passed, false);
    assert.equal(failReport.issues[0]?.reason, 'missing');
  });
});
