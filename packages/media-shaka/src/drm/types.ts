/** Minimal EME `MediaKeySession` contract for license challenge and status updates. */
export interface DrmKeySessionLike {
  keyStatuses?: { forEach?(cb: (status: string) => void): void };
  addEventListener?(type: string, listener: (ev: { message?: ArrayBuffer }) => void): void;
  generateRequest(initDataType: string, initData: BufferSource): Promise<void>;
  update(response: BufferSource): Promise<void>;
  close?(): Promise<void>;
}

/** Minimal EME `MediaKeys` factory creating individual license key sessions. */
export interface MediaKeysLike {
  createSession(): DrmKeySessionLike;
}

/** Minimal EME `MediaKeySystemAccess` handle resolving a `MediaKeys` instance. */
export interface MediaKeySystemAccessLike {
  createMediaKeys(): Promise<MediaKeysLike>;
}

/** Structural subset of `navigator` exposing EME key-system capability probing. */
export interface DrmNavigatorLike {
  requestMediaKeySystemAccess?(
    keySystem: string,
    supportedConfigurations: MediaKeySystemConfiguration[],
  ): Promise<MediaKeySystemAccessLike>;
}

/** Fetch signature used to POST binary EME license challenges and read raw responses. */
export interface DrmFetchLike {
  (url: string, init?: { method?: string; headers?: Record<string, string>; body?: ArrayBuffer }): Promise<{
    ok: boolean; status: number; headers?: { get?(name: string): string | null }; arrayBuffer(): Promise<ArrayBuffer>;
  }>;
}

/** Error subtype carrying a machine-readable DRM fault code (e.g. `DRM_UNSUPPORTED`). */
export interface CodedError extends Error {
  code?: string;
}
