/** Canonical OpenAPI specification version used by L0 contract documents. */
export const L0_OPENAPI_VERSION = '3.1.0' as const;

/** Canonical media types used in L0 OpenAPI request and response payloads. */
export const L0_OPENAPI_MEDIA_TYPES = /*#__PURE__*/ Object.freeze({
  JSON: 'application/json',
} as const);

/** Canonical HTTP status code keys used in L0 OpenAPI operation responses. */
export const L0_OPENAPI_HTTP_STATUS = /*#__PURE__*/ Object.freeze({
  OK: '200',
  BAD_REQUEST: '400',
  FORBIDDEN: '403',
  NOT_FOUND: '404',
  INTERNAL_SERVER_ERROR: '500',
} as const);

/** Canonical `/v1/l0/*` endpoint paths exposed by the L0 OpenAPI contract. */
export const L0_OPENAPI_PATHS = /*#__PURE__*/ Object.freeze({
  CAPABILITIES: '/v1/l0/capabilities',
  CATALOG: '/v1/l0/catalog',
  ITEM_BY_ID: '/v1/l0/items/{id}',
  PLAYBACK_BY_ID: '/v1/l0/playback/{id}',
} as const);

/** Default metadata values used when building an L0 OpenAPI document. */
export const L0_OPENAPI_DEFAULTS = /*#__PURE__*/ Object.freeze({
  TITLE: 'OpenClient L0 Generic Media Contract API',
  SERVER_URL: 'https://api.example.invalid',
} as const);
