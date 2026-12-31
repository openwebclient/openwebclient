import { L0_CONTRACT_VERSION } from './envelope.ts';
import { TRACK_SWITCH_MODES } from './playback.ts';

/** JSON Schema Draft 2020-12 definitions for core L0 interoperability types. */
export const L0_JSON_SCHEMA = /*#__PURE__*/ Object.freeze({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://openwebclient.org/schemas/l0-contract-v1.json',
  title: 'OpenClient L0 Contract Schema',
  type: 'object',
  $defs: {
    L0PaginationMeta: {
      type: 'object',
      properties: {
        cursor: { type: ['string', 'null'] },
        nextCursor: { type: ['string', 'null'] },
        prevCursor: { type: ['string', 'null'] },
        limit: { type: 'integer', minimum: 1 },
        offset: { type: 'integer', minimum: 0 },
        totalCount: { type: 'integer', minimum: 0 },
        hasMore: { type: 'boolean' },
      },
    },
    L0ResourceEnvelope: {
      type: 'object',
      required: ['contractVersion', 'providerId', 'resourceType', 'id', 'title', 'capabilities', 'payload', 'meta'],
      properties: {
        contractVersion: { const: L0_CONTRACT_VERSION },
        providerId: { type: 'string', minLength: 1 },
        resourceType: { type: 'string', minLength: 1 },
        id: { type: 'string', minLength: 1 },
        title: { type: 'string' },
        capabilities: { type: 'object', additionalProperties: { type: 'boolean' } },
        payload: {},
        meta: {
          type: 'object',
          properties: {
            requestId: { type: 'string' },
            correlationId: { type: 'string' },
            timestamp: { type: 'string' },
            etag: { type: 'string' },
            cacheTtlSec: { type: 'integer', minimum: 0 },
            pagination: { $ref: '#/$defs/L0PaginationMeta' },
          },
        },
      },
    },
    ContractError: {
      type: 'object',
      required: ['code', 'status', 'retryable', 'providerId', 'correlationId', 'message'],
      properties: {
        code: { type: 'string', minLength: 1 },
        status: { type: 'integer', minimum: 100, maximum: 599 },
        retryable: { type: 'boolean' },
        providerId: { type: 'string', minLength: 1 },
        correlationId: { type: 'string', minLength: 1 },
        message: { type: 'string' },
      },
    },
    PlaybackSourceDescriptor: {
      type: 'object',
      required: ['url', 'protocol', 'container', 'videoCodec', 'audioCodec', 'bitrateBps', 'drmScheme', 'audioTracks', 'subtitles', 'trickplay'],
      properties: {
        url: { type: 'string', minLength: 1 },
        protocol: { type: 'string', minLength: 1 },
        container: { type: 'string', minLength: 1 },
        videoCodec: { type: ['string', 'null'] },
        audioCodec: { type: ['string', 'null'] },
        bitrateBps: { type: ['integer', 'null'], minimum: 0 },
        drmScheme: { type: 'string', minLength: 1 },
        audioTracks: {
          type: 'array',
          items: { type: 'object', required: ['id', 'language', 'label', 'switchMode'], properties: { id: { type: 'string' }, language: { type: 'string' }, label: { type: 'string' }, switchMode: { type: 'string', enum: TRACK_SWITCH_MODES } } },
        },
        subtitles: {
          type: 'array',
          items: { type: 'object', properties: { id: { type: 'string' }, language: { type: 'string' }, label: { type: 'string' }, switchMode: { type: 'string', enum: TRACK_SWITCH_MODES }, burnedIn: { type: 'boolean' } } },
        },
        trickplay: { type: ['object', 'null'] },
      },
    },
  },
});

/** Configuration options for `buildL0OpenApiDocument`. */
export interface L0OpenApiOptions {
  readonly title?: string;
  readonly version?: string;
  readonly serverUrl?: string;
}

/** Deterministic OpenAPI 3.1.0 specification structure for L0 interoperability. */
export interface L0OpenApiDocument {
  readonly openapi: '3.1.0';
  readonly info: { readonly title: string; readonly version: string };
  readonly servers: ReadonlyArray<{ readonly url: string }>;
  readonly paths: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  readonly components: { readonly schemas: Readonly<Record<string, unknown>> };
}

const opEntry = (operationId: string, okStatus: string, okDesc: string, okSchema: string, errStatus: string, errDesc: string) => {
  const jsonRef = ($ref: string) => Object.freeze({ 'application/json': Object.freeze({ schema: Object.freeze({ $ref }) }) });
  return Object.freeze({
    operationId,
    responses: Object.freeze({
      [okStatus]: Object.freeze({ description: okDesc, content: jsonRef(`#/components/schemas/${okSchema}`) }),
      [errStatus]: Object.freeze({ description: errDesc, content: jsonRef('#/components/schemas/ContractError') }),
    }),
  });
};

/** Builds a deterministic OpenAPI 3.1.0 specification for L0 client-middleware-backend contracts. */
export const buildL0OpenApiDocument = (options: L0OpenApiOptions = {}): L0OpenApiDocument => {
  const title = options.title ?? 'OpenClient L0 Generic Media Contract API';
  const version = options.version ?? L0_CONTRACT_VERSION;
  const serverUrl = options.serverUrl ?? 'https://api.example.invalid';
  const defs = L0_JSON_SCHEMA.$defs;

  return Object.freeze({
    openapi: '3.1.0',
    info: Object.freeze({ title, version }),
    servers: Object.freeze([Object.freeze({ url: serverUrl })]),
    paths: Object.freeze({
      '/v1/l0/capabilities': Object.freeze({ get: opEntry('getL0Capabilities', '200', 'Provider L0 capability envelope', 'L0ResourceEnvelope', '500', 'Normalized contract error') }),
      '/v1/l0/catalog': Object.freeze({ get: opEntry('listL0Catalog', '200', 'Paginated L0 catalog envelope', 'L0ResourceEnvelope', '400', 'Invalid query parameters') }),
      '/v1/l0/items/{id}': Object.freeze({ get: opEntry('getL0Item', '200', 'Single L0 item envelope', 'L0ResourceEnvelope', '404', 'Item not found') }),
      '/v1/l0/playback/{id}': Object.freeze({ post: opEntry('resolveL0Playback', '200', 'Resolved playback source descriptor', 'PlaybackSourceDescriptor', '403', 'Playback unauthorized') }),
    }),
    components: Object.freeze({
      schemas: Object.freeze({
        ContractError: defs.ContractError,
        L0PaginationMeta: defs.L0PaginationMeta,
        L0ResourceEnvelope: defs.L0ResourceEnvelope,
        PlaybackSourceDescriptor: defs.PlaybackSourceDescriptor,
      }),
    }),
  });
};
