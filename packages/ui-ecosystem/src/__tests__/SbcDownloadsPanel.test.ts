import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcDownloadsPanel } from '@openwebclient/ui-ecosystem/SbcDownloadsPanel';
import { mountComponent } from '#test-harness';

describe('SbcDownloadsPanel', () => {
  it('emits remove action for queued downloads', () => {
    const { root, dispatched } = mountComponent(SbcDownloadsPanel, {
      props: { downloads: [{ id: 'dl-1', title: 'Movie', progressPct: 100, expiresInHours: 48 }] },
    });
    root.querySelector('button[data-id="dl-1"]')?.click();
    assert.deepEqual(dispatched[0], {
      type: 'sbc-download-action',
      detail: { action: 'remove', itemId: 'dl-1' },
    });
  });
});
