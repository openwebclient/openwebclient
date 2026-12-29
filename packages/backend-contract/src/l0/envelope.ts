import type { BackendCapabilities } from '@openwebclient/data-types/backend';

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

/** Inputs accepted by `createL0Envelope`. */
export interface CreateL0EnvelopeInput<T> {
  readonly providerId: string;
  readonly resourceType: L0ResourceType;
  readonly id: string;
  readonly title: string;
  readonly capabilities?: L0Capabilities;
  readonly payload: T;
  readonly meta?: L0EnvelopeMeta;
}

/** Inputs accepted by `createL0CollectionEnvelope`. */
export interface CreateL0CollectionEnvelopeInput<T> {
  readonly providerId: string;
  readonly resourceType: L0ResourceType;
  readonly id: string;
  readonly title: string;
  readonly items: ReadonlyArray<T>;
  readonly capabilities?: L0Capabilities;
  readonly pagination?: L0PaginationMeta;
  readonly meta?: Omit<L0EnvelopeMeta, 'pagination'>;
}

/** Normalizes and freezes partial pagination metadata with consistent `hasMore` defaults. */
export const normalizeL0Pagination = (input: Partial<L0PaginationMeta> = {}): L0PaginationMeta => {
  const hasMore = typeof input.hasMore === 'boolean' ? input.hasMore : Boolean(input.nextCursor);
  return Object.freeze({
    ...(input.cursor !== undefined ? { cursor: input.cursor } : {}),
    ...(input.nextCursor !== undefined ? { nextCursor: input.nextCursor } : {}),
    ...(input.prevCursor !== undefined ? { prevCursor: input.prevCursor } : {}),
    ...(typeof input.limit === 'number' ? { limit: input.limit } : {}),
    ...(typeof input.offset === 'number' ? { offset: input.offset } : {}),
    ...(typeof input.totalCount === 'number' ? { totalCount: input.totalCount } : {}),
    hasMore,
  });
};

/** Constructs an immutable, contract-versioned `L0ResourceEnvelope<T>`. */
export const createL0Envelope = <T>(input: CreateL0EnvelopeInput<T>): L0ResourceEnvelope<T> => {
  const providerId = input.providerId.trim();
  const id = input.id.trim();
  if (!providerId) throw new Error('L0ResourceEnvelope requires a non-empty "providerId".');
  if (!id) throw new Error('L0ResourceEnvelope requires a non-empty "id".');
  if (!input.resourceType) throw new Error('L0ResourceEnvelope requires a non-empty "resourceType".');

  const metaInput = input.meta ?? {};
  const meta: L0EnvelopeMeta = Object.freeze({
    ...metaInput,
    ...(metaInput.pagination ? { pagination: normalizeL0Pagination(metaInput.pagination) } : {}),
  });

  return Object.freeze({
    contractVersion: L0_CONTRACT_VERSION,
    providerId,
    resourceType: input.resourceType,
    id,
    title: input.title,
    capabilities: Object.freeze({ ...(input.capabilities ?? {}) }),
    payload: input.payload,
    meta,
  });
};

/** Constructs an immutable `L0ResourceEnvelope` wrapping an array payload and normalized pagination. */
export const createL0CollectionEnvelope = <T>(
  input: CreateL0CollectionEnvelopeInput<T>,
): L0ResourceEnvelope<ReadonlyArray<T>> => {
  return createL0Envelope({
    providerId: input.providerId, resourceType: input.resourceType, id: input.id, title: input.title,
    ...(input.capabilities ? { capabilities: input.capabilities } : {}),
    payload: Object.freeze([...input.items]),
    meta: { ...(input.meta ?? {}), pagination: normalizeL0Pagination({ totalCount: input.items.length, ...input.pagination }) },
  });
};

const isPlainRecord = (val: unknown): val is object => {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
};

/** Runtime type guard verifying whether `value` satisfies `L0ResourceEnvelope<unknown>`. */
export const isL0ResourceEnvelope = (value: unknown): value is L0ResourceEnvelope<unknown> => {
  if (!isPlainRecord(value)) return false;

  const contractVersion = Reflect.get(value, 'contractVersion');
  const providerId = Reflect.get(value, 'providerId');
  const resourceType = Reflect.get(value, 'resourceType');

  if (contractVersion !== L0_CONTRACT_VERSION || typeof providerId !== 'string' || !providerId) return false;
  if (typeof resourceType !== 'string' || !resourceType) return false;

  const id = Reflect.get(value, 'id');
  const title = Reflect.get(value, 'title');
  const capabilities = Reflect.get(value, 'capabilities');
  const meta = Reflect.get(value, 'meta');
  return typeof id === 'string' && id.length > 0 && typeof title === 'string' && 'payload' in value && isPlainRecord(capabilities) && isPlainRecord(meta);
};
