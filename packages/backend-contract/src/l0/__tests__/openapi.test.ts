import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { L0_CONTRACT_VERSION } from '../envelope.ts';
import { buildL0OpenApiDocument, L0_JSON_SCHEMA } from '../openapi.ts';

describe('L0 OpenAPI 3.1 & JSON Schema (#168)', () => {
  it('builds deterministic OpenAPI 3.1.0 documents and exposes canonical L0_JSON_SCHEMA', () => {
    const docA = buildL0OpenApiDocument({ serverUrl: 'https://gateway.example.invalid' });
    const docB = buildL0OpenApiDocument({ serverUrl: 'https://gateway.example.invalid' });

    assert.equal(docA.openapi, '3.1.0');
    assert.equal(docA.info.version, L0_CONTRACT_VERSION);
    assert.equal(docA.servers[0]?.url, 'https://gateway.example.invalid');
    assert.equal(JSON.stringify(docA), JSON.stringify(docB));
    assert.ok('/v1/l0/catalog' in docA.paths);
    assert.ok('/v1/l0/playback/{id}' in docA.paths);
    assert.ok('L0ResourceEnvelope' in docA.components.schemas);
    assert.ok('ContractError' in docA.components.schemas);
    assert.ok('PlaybackSourceDescriptor' in docA.components.schemas);
    assert.equal(L0_JSON_SCHEMA.$schema, 'https://json-schema.org/draft/2020-12/schema');
  });
});
