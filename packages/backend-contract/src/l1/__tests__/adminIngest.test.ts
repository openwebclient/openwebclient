import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ADMIN_INGEST_CAPABILITY,
  isAdminIngestStorageExtension,
  type AdminIngestStorageExtension,
} from '../adminIngest.ts';

describe('L1 AdminIngestStorageExtension (#169)', () => {
  it('validates multipart upload lifecycle, scheduled tasks, and library scan', async () => {
    const ext: AdminIngestStorageExtension = {
      async initMultipartUpload(input) {
        return {
          uploadId: 'up-1',
          objectKey: `uploads/${input.filename}`,
          partSizeBytes: input.partSizeBytes ?? 5_242_880,
          totalParts: 2,
          expiresAt: '2026-01-01T01:00:00Z',
        };
      },
      async signMultipartPart(input) {
        return {
          uploadId: input.uploadId,
          partNumber: input.partNumber,
          signedUrl: `https://uploads.example.invalid/${input.uploadId}/${input.partNumber}`,
          expiresAt: '2026-01-01T00:15:00Z',
        };
      },
      async completeMultipartUpload(input) {
        return { uploadId: input.uploadId, objectKey: 'uploads/movie.mkv', assetId: 'asset-1', status: 'processing' };
      },
      async abortMultipartUpload(input) {
        return { uploadId: input.uploadId, aborted: true };
      },
      async listScheduledTasks() {
        return [{ id: 'task-scan', name: 'Scan Library', state: 'idle' }];
      },
      async triggerScheduledTask(taskId) {
        return { id: taskId, name: 'Scan Library', state: 'running' };
      },
      async triggerLibraryScan(libraryId = null) {
        return { libraryId, scanId: 'scan-1', queued: true };
      },
    };

    assert.equal(ADMIN_INGEST_CAPABILITY, 'adminIngest');
    assert.equal(isAdminIngestStorageExtension(ext), true);
    const init = await ext.initMultipartUpload({ filename: 'movie.mkv', contentType: 'video/x-matroska', sizeBytes: 10_000_000 });
    assert.equal(init.totalParts, 2);
    const signed = await ext.signMultipartPart({ uploadId: init.uploadId, partNumber: 1 });
    assert.ok(signed.signedUrl.includes('/up-1/1'));
    const done = await ext.completeMultipartUpload({ uploadId: init.uploadId, parts: [{ partNumber: 1, etag: 'e1' }] });
    assert.equal(done.assetId, 'asset-1');
    assert.equal((await ext.triggerLibraryScan('lib-1')).queued, true);
    assert.equal(isAdminIngestStorageExtension({ listScheduledTasks: () => [] }), false);
  });
});
