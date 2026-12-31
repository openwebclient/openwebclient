import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { L0_CONTRACT_VERSION } from '../envelope.ts';
import {
  buildL0OpenApiDocument,
  L0_JSON_SCHEMA,
  L0_OPENAPI_DEFAULTS,
  L0_OPENAPI_HTTP_STATUS,
  L0_OPENAPI_MEDIA_TYPES,
  L0_OPENAPI_PATHS,
  L0_OPENAPI_VERSION,
} from '../index.ts';

describe('L0 OpenAPI 3.1 & JSON Schema (#168)', () => {
  it('builds deterministic OpenAPI 3.1.0 documents and exposes canonical L0_JSON_SCHEMA', () => {
    const docA = buildL0OpenApiDocument({ serverUrl: 'https://gateway.example.invalid' });
    const docB = buildL0OpenApiDocument({ serverUrl: 'https://gateway.example.invalid' });

    assert.equal(docA.openapi, L0_OPENAPI_VERSION);
    assert.equal(docA.info.title, L0_OPENAPI_DEFAULTS.TITLE);
    assert.equal(docA.info.version, L0_CONTRACT_VERSION);
    assert.equal(docA.servers[0]?.url, 'https://gateway.example.invalid');
    assert.equal(JSON.stringify(docA), JSON.stringify(docB));
    assert.ok(L0_OPENAPI_PATHS.CATALOG in docA.paths);
    assert.ok(L0_OPENAPI_PATHS.PLAYBACK_BY_ID in docA.paths);
    assert.ok('L0ResourceEnvelope' in docA.components.schemas);
    assert.ok('ContractError' in docA.components.schemas);
    assert.ok('PlaybackSourceDescriptor' in docA.components.schemas);
    assert.equal(L0_JSON_SCHEMA.$schema, 'https://json-schema.org/draft/2020-12/schema');
  });

  it('exposes frozen OpenAPI constant registries', () => {
    assert.equal(Object.isFrozen(L0_OPENAPI_MEDIA_TYPES), true);
    assert.equal(Object.isFrozen(L0_OPENAPI_HTTP_STATUS), true);
    assert.equal(Object.isFrozen(L0_OPENAPI_PATHS), true);
    assert.equal(Object.isFrozen(L0_OPENAPI_DEFAULTS), true);
    assert.equal(L0_OPENAPI_MEDIA_TYPES.JSON, 'application/json');
    assert.equal(L0_OPENAPI_HTTP_STATUS.OK, '200');
  });
});
