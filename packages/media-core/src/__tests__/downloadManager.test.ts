import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInMemoryBackendAdapter } from '@openwebclient/backend-contract';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createDownloadManager } from '#src/downloadManager';

describe('createDownloadManager', () => {
  it('queues and removes offline media downloads', async () => {
    const eventBus = createEventBus();
    const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
    const downloads = createDownloadManager({ backend, eventBus });

    await downloads.queueDownload({ id: 'dl-1', title: 'Offline Doc' });
    assert.equal(downloads.list().length, 1);
    downloads.removeDownload('dl-1');
    assert.equal(downloads.list().length, 0);
  });
});
