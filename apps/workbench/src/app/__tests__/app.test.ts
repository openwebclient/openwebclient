import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bootWorkbench } from '../app.ts';

describe('workbench/app', () => {
  it('exports bootWorkbench cleanly without executing DOM bootstrap in SSR/Node', () => {
    assert.equal(typeof bootWorkbench, 'function');
  });
});
