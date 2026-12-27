import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createWorkbenchDownloads } from '../actions/downloads.ts';

describe('workbench/downloads', () => {
  it('queues, deduplicates, lists, and removes in-memory offline downloads with titles', async () => {
    const downloads = createWorkbenchDownloads();
    assert.deepEqual(downloads.list(), []);

    const entry = await downloads.queue({ id: 'feature-001', title: 'Sintel' });
    assert.equal(entry.id, 'feature-001');
    assert.equal(entry.title, 'Sintel');
    assert.equal(entry.status, 'completed');
    assert.equal(entry.progressPct, 100);
    assert.equal(entry.expiresInHours, 72);
    assert.ok(entry.downloadUrl?.includes('feature-001'));
    assert.equal(downloads.list().length, 1);

    await downloads.queue({ id: 'feature-001', title: 'Sintel — Updated' });
    assert.equal(downloads.list().length, 1, 're-queueing replaces the same item instead of duplicating');
    assert.equal(downloads.list()[0]?.title, 'Sintel — Updated');

    const removed = downloads.remove('feature-001');
    assert.deepEqual(removed, { removed: true, title: 'Sintel — Updated' });
    assert.equal(downloads.list().length, 0);

    assert.deepEqual(downloads.remove('missing'), { removed: false, title: null });
  });
});
