import type { BackendCapabilities } from './backend.ts';

/** Canonical L0 contract wire version stamped onto all envelopes. */
export const L0_CONTRACT_VERSION = '1.0' as const;

/** Canonical L0 resource kinds shared across media providers and middleware layers. */
export type L0ResourceType =
  | 'media' | 'series' | 'season' | 'episode' | 'channel' | 'program'
  | 'collection' | 'playlist' | 'user' | 'profile' | 'session' | 'library'
  | 'album' | 'track' | 'book' | 'comic' | 'photo' | (string & {});

/** Capability flag map accepted by L0 envelopes (supports core `BackendCapabilities` and L1 extensions). */
export type L0Capabilities = Readonly<Partial<BackendCapabilities>> | Readonly<Record<string, boolean>>;

/** Cursor and offset pagination metadata carried inside `L0EnvelopeMeta`. */
export interface L0PaginationMeta {
  readonly cursor?: string | null;
  readonly nextCursor?: string | null;
  readonly prevCursor?: string | null;
  readonly limit?: number;
  readonly offset?: number;
  readonly totalCount?: number;
  readonly hasMore?: boolean;
}

/** Operational tracing, caching, and pagination metadata attached to an L0 envelope. */
export interface L0EnvelopeMeta {
  readonly requestId?: string;
  readonly correlationId?: string;
  readonly timestamp?: string;
  readonly etag?: string;
  readonly cacheTtlSec?: number;
  readonly pagination?: L0PaginationMeta;
}

/** Canonical L0 generic resource envelope bridging front-end, middleware, and backends. */
export interface L0ResourceEnvelope<T> {
  readonly contractVersion: typeof L0_CONTRACT_VERSION;
  readonly providerId: string;
  readonly resourceType: L0ResourceType;
  readonly id: string;
  readonly title: string;
  readonly capabilities: L0Capabilities;
  readonly payload: T;
  readonly meta: L0EnvelopeMeta;
}

/** Canonical L0 normalized error codes shared across adapters and middleware. */
export type L0ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'UPSTREAM_ERROR'
  | 'UNAVAILABLE'
  | 'CAPABILITY_UNSUPPORTED'
  | 'CONTRACT_VIOLATION'
  | 'INTERNAL_ERROR'
  | (string & {});

/** Serializable fields carried by every `ContractError`. */
export interface ContractErrorOptions {
  readonly code: L0ErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly providerId: string;
  readonly correlationId: string;
  readonly message: string;
  readonly cause?: unknown;
}

/** Normalized L0 contract error shape preserving provider, correlation ID, HTTP status, and retryability. */
export interface ContractError extends Error {
  readonly code: L0ErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly providerId: string;
  readonly correlationId: string;
  toJSON(): Omit<ContractErrorOptions, 'cause'>;
}

/** Streaming transport protocol advertised by a `PlaybackSourceDescriptor`. */
export type L0PlaybackProtocol = 'hls' | 'dash' | 'mp4' | 'webm' | 'mkv' | 'webrtc' | 'audio' | (string & {});

/** Content protection scheme required for playback decryption. */
export type L0DrmScheme = 'none' | 'widevine' | 'fairplay' | 'playready' | 'clearkey' | (string & {});

/** Normalized subtitle or closed-caption track attached to an L0 playback source. */
export interface L0SubtitleDescriptor {
  readonly id: string;
  readonly language: string;
  readonly label: string;
  readonly format: 'vtt' | 'srt' | 'ass' | 'ttml' | (string & {});
  readonly url?: string;
  readonly embedded?: boolean;
  readonly forced?: boolean;
  readonly default?: boolean;
}

/** Normalized scrub-preview sprite sheet metadata for timeline trickplay. */
export interface L0TrickplayDescriptor {
  readonly width: number;
  readonly height: number;
  readonly intervalMs: number;
  readonly spriteUrls: ReadonlyArray<string>;
  readonly tileWidth?: number;
  readonly tileHeight?: number;
}

/** Canonical L0 stream source descriptor consumed by player adapters across providers. */
export interface PlaybackSourceDescriptor {
  readonly url: string;
  readonly protocol: L0PlaybackProtocol;
  readonly container: string;
  readonly videoCodec: string | null;
  readonly audioCodec: string | null;
  readonly bitrateBps: number | null;
  readonly drmScheme: L0DrmScheme;
  readonly subtitles: ReadonlyArray<L0SubtitleDescriptor>;
  readonly trickplay: L0TrickplayDescriptor | null;
}
