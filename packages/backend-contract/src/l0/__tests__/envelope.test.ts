import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  L0_CONTRACT_VERSION,
  createL0CollectionEnvelope,
  createL0Envelope,
  isL0ResourceEnvelope,
  normalizeL0Pagination,
} from '../envelope.ts';

describe('L0 envelope (#168)', () => {
  it('creates an immutable L0ResourceEnvelope with normalized pagination metadata', () => {
    const env = createL0Envelope({
      providerId: 'jellyfin-prod',
      resourceType: 'media',
      id: 'item-42',
      title: 'Orbital Sunrise',
      capabilities: { directPlayTranscode: true, liveTvEpg: false },
      payload: { durationSec: 5400 },
      meta: {
        correlationId: 'corr-123',
        pagination: { cursor: 'c1', nextCursor: 'c2', limit: 25, totalCount: 100 },
      },
    });

    assert.equal(env.contractVersion, L0_CONTRACT_VERSION);
    assert.equal(env.providerId, 'jellyfin-prod');
    assert.equal(env.resourceType, 'media');
    assert.equal(env.id, 'item-42');
    assert.equal(env.meta.pagination?.hasMore, true);
    assert.equal(Object.isFrozen(env), true);
    assert.equal(isL0ResourceEnvelope(env), true);
  });

  it('creates a collection envelope and rejects malformed inputs or envelopes', () => {
    const col = createL0CollectionEnvelope({
      providerId: 'ott-stg',
      resourceType: 'collection',
      id: 'rail-top',
      title: 'Top Picks',
      items: [{ id: 'a' }, { id: 'b' }],
    });

    assert.equal(col.payload.length, 2);
    assert.equal(col.meta.pagination?.totalCount, 2);
    assert.equal(col.meta.pagination?.hasMore, false);
    assert.deepEqual(normalizeL0Pagination({ limit: 10 }), { limit: 10, hasMore: false });

    assert.throws(() => createL0Envelope({ providerId: ' ', resourceType: 'media', id: '1', title: 'X', payload: {} }), /providerId/);
    assert.throws(() => createL0Envelope({ providerId: 'p', resourceType: 'media', id: '', title: 'X', payload: {} }), /id/);
    assert.equal(isL0ResourceEnvelope(null), false);
    assert.equal(isL0ResourceEnvelope({ contractVersion: '2.0' }), false);
  });
});
