/** L1 capability identifier for multipart media ingest, scheduled tasks, and library scans. */
export const ADMIN_INGEST_CAPABILITY = 'adminIngest' as const;

/** Input payload for initiating a multipart container upload (`openclient-security-plane#64`). */
export interface MultipartUploadInitInput {
  readonly filename: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly libraryId?: string;
  readonly partSizeBytes?: number;
  readonly checksumSha256?: string;
}

/** Multipart upload session metadata returned by `initMultipartUpload`. */
export interface MultipartUploadInitResult {
  readonly uploadId: string;
  readonly objectKey: string;
  readonly partSizeBytes: number;
  readonly totalParts: number;
  readonly expiresAt: string;
}

/** Input payload for presigning a single multipart upload chunk. */
export interface MultipartPartSignInput {
  readonly uploadId: string;
  readonly partNumber: number;
  readonly contentMd5?: string;
  readonly contentSha256?: string;
}

/** Presigned upload URL and required headers for one multipart chunk. */
export interface MultipartPartSignResult {
  readonly uploadId: string;
  readonly partNumber: number;
  readonly signedUrl: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly expiresAt: string;
}

/** ETag confirmation pair for one uploaded multipart chunk. */
export interface MultipartCompletedPart {
  readonly partNumber: number;
  readonly etag: string;
}

/** Input payload to finalize a multipart upload once all parts are uploaded. */
export interface MultipartUploadCompleteInput {
  readonly uploadId: string;
  readonly parts: ReadonlyArray<MultipartCompletedPart>;
}

/** Completion response referencing the ingested media asset identifier. */
export interface MultipartUploadCompleteResult {
  readonly uploadId: string;
  readonly objectKey: string;
  readonly assetId: string;
  readonly status: 'completed' | 'processing';
}

/** Input payload to abort an in-progress multipart upload and reclaim storage. */
export interface MultipartUploadAbortInput {
  readonly uploadId: string;
  readonly reason?: string;
}

/** Result returned after aborting a multipart upload session. */
export interface MultipartUploadAbortResult {
  readonly uploadId: string;
  readonly aborted: boolean;
}

/** Background maintenance task descriptor exposed to admin consoles. */
export interface ScheduledTaskSummary {
  readonly id: string;
  readonly name: string;
  readonly state: 'idle' | 'running' | 'completed' | 'failed';
  readonly lastRunAt?: string;
  readonly nextRunAt?: string;
}

/** Result returned after queueing a full or library-scoped metadata scan. */
export interface LibraryScanTriggerResult {
  readonly libraryId: string | null;
  readonly scanId: string;
  readonly queued: boolean;
}

/** Opt-in L1 extension for multipart container uploads, scheduled tasks, and library scans. */
export interface AdminIngestStorageExtension {
  initMultipartUpload(input: MultipartUploadInitInput): Promise<MultipartUploadInitResult>;
  signMultipartPart(input: MultipartPartSignInput): Promise<MultipartPartSignResult>;
  completeMultipartUpload(input: MultipartUploadCompleteInput): Promise<MultipartUploadCompleteResult>;
  abortMultipartUpload(input: MultipartUploadAbortInput): Promise<MultipartUploadAbortResult>;
  listScheduledTasks(): Promise<ReadonlyArray<ScheduledTaskSummary>>;
  triggerScheduledTask(taskId: string): Promise<ScheduledTaskSummary>;
  triggerLibraryScan(libraryId?: string | null): Promise<LibraryScanTriggerResult>;
}

/** Runtime guard verifying whether `value` implements `AdminIngestStorageExtension`. */
export const isAdminIngestStorageExtension = (value: unknown): value is AdminIngestStorageExtension => {
  if (!value || typeof value !== 'object') return false;
  return (
    typeof Reflect.get(value, 'initMultipartUpload') === 'function' &&
    typeof Reflect.get(value, 'signMultipartPart') === 'function' &&
    typeof Reflect.get(value, 'completeMultipartUpload') === 'function' &&
    typeof Reflect.get(value, 'abortMultipartUpload') === 'function' &&
    typeof Reflect.get(value, 'listScheduledTasks') === 'function' &&
    typeof Reflect.get(value, 'triggerScheduledTask') === 'function' &&
    typeof Reflect.get(value, 'triggerLibraryScan') === 'function'
  );
};
