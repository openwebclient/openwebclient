import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mockFactory } from '#core/mockFactory';

describe('mockFactory', () => {
  it('should produce shallow clones with partial overrides', () => {
    const createItem = mockFactory({ id: 'item-1', title: 'Base', rating: 'PG' });
    const custom = createItem({ id: 'item-2', title: 'Custom' });

    assert.deepEqual(custom, { id: 'item-2', title: 'Custom', rating: 'PG' });
    assert.notEqual(createItem(), createItem());
  });
});
