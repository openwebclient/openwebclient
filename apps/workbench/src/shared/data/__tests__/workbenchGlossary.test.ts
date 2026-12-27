import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WORKBENCH_GLOSSARY } from '../workbenchGlossary.ts';

describe('workbench/workbenchGlossary', () => {
  it('defines canonical plain-language glossary terms with formal expansions', () => {
    assert.ok(WORKBENCH_GLOSSARY['lrud']);
    assert.ok(WORKBENCH_GLOSSARY['eme-cdm']?.aliases?.includes('EME'));
    assert.ok(WORKBENCH_GLOSSARY['sdui']);
    assert.ok(WORKBENCH_GLOSSARY['webvtt']);
  });
});
