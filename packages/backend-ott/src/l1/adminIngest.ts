import type {
  AdminIngestStorageExtension,
  LibraryScanTriggerResult,
  MultipartPartSignInput,
  MultipartPartSignResult,
  MultipartUploadAbortInput,
  MultipartUploadAbortResult,
  MultipartUploadCompleteInput,
  MultipartUploadCompleteResult,
  MultipartUploadInitInput,
  MultipartUploadInitResult,
  ScheduledTaskSummary,
} from '@openwebclient/backend-contract/l1';
import type { JsonHttpRequest } from '@openwebclient/data-types/backend';

/** Creates an L1 `AdminIngestStorageExtension` backed by Streaming OTT ingest and admin endpoints. */
export const createStreamingOttAdminIngestL1 = (
  request: JsonHttpRequest,
): AdminIngestStorageExtension => ({
  async initMultipartUpload(input: MultipartUploadInitInput): Promise<MultipartUploadInitResult> {
    return request<MultipartUploadInitResult>('POST', '/ingest/v1/uploads/multipart/init', {
      body: input,
    });
  },
  async signMultipartPart(input: MultipartPartSignInput): Promise<MultipartPartSignResult> {
    return request<MultipartPartSignResult>(
      'POST',
      `/ingest/v1/uploads/multipart/${encodeURIComponent(input.uploadId)}/parts/${input.partNumber}/sign`,
      {
        body: {
          ...(input.contentMd5 ? { contentMd5: input.contentMd5 } : {}),
          ...(input.contentSha256 ? { contentSha256: input.contentSha256 } : {}),
        },
      },
    );
  },
  async completeMultipartUpload(
    input: MultipartUploadCompleteInput,
  ): Promise<MultipartUploadCompleteResult> {
    return request<MultipartUploadCompleteResult>(
      'POST',
      `/ingest/v1/uploads/multipart/${encodeURIComponent(input.uploadId)}/complete`,
      { body: { parts: input.parts } },
    );
  },
  async abortMultipartUpload(input: MultipartUploadAbortInput): Promise<MultipartUploadAbortResult> {
    return request<MultipartUploadAbortResult>(
      'POST',
      `/ingest/v1/uploads/multipart/${encodeURIComponent(input.uploadId)}/abort`,
      { body: { ...(input.reason ? { reason: input.reason } : {}) } },
    );
  },
  async listScheduledTasks(): Promise<ReadonlyArray<ScheduledTaskSummary>> {
    const data = await request<{ tasks?: ReadonlyArray<ScheduledTaskSummary> }>('GET', '/admin/v1/tasks');
    return Array.isArray(data.tasks) ? data.tasks : [];
  },
  async triggerScheduledTask(taskId: string): Promise<ScheduledTaskSummary> {
    return request<ScheduledTaskSummary>('POST', `/admin/v1/tasks/${encodeURIComponent(taskId)}/run`);
  },
  async triggerLibraryScan(libraryId?: string | null): Promise<LibraryScanTriggerResult> {
    return request<LibraryScanTriggerResult>('POST', '/admin/v1/library/scan', {
      body: { libraryId: libraryId ?? null },
    });
  },
});
