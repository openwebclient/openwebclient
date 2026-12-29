/** Default bounded startup budget for stream attachment and adaptive manifest loading. */
export const DEFAULT_STREAM_LOAD_TIMEOUT_MS = 20_000;

/** Error raised when stream attachment or adaptive loading exceeds its bounded timeout. */
export class StreamLoadTimeoutError extends Error {
  readonly timeoutMs: number;

  constructor(timeoutMs: number) {
    super(`Stream load timed out after ${timeoutMs} ms.`);
    this.name = 'StreamLoadTimeoutError';
    this.timeoutMs = timeoutMs;
  }
}

/** Identifies timeout failures so fallback registries rethrow instead of masking them. */
export const isStreamLoadTimeoutError = (error: unknown): error is StreamLoadTimeoutError => {
  return (
    error instanceof StreamLoadTimeoutError ||
    (error instanceof Error && error.name === 'StreamLoadTimeoutError')
  );
};

/**
 * Bounds a stream operation that must settle before playback can start.
 * Non-finite or non-positive timeouts disable the timer; timers clear on settle.
 */
export const withStreamLoadTimeout = <T>(task: Promise<T>, timeoutMs: number): Promise<T> => {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return task;
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new StreamLoadTimeoutError(timeoutMs)), timeoutMs);
    task.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
};
