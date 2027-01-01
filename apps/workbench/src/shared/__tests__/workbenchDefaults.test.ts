import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CATALOG_STREAM_FORMAT } from '@openwebclient/app-kit/catalog';
import { WORKBENCH_DEFAULTS } from '../workbenchDefaults.ts';

describe('WORKBENCH_DEFAULTS', () => {
  it('freezes canonical workbench fallback values', () => {
    assert.equal(Object.isFrozen(WORKBENCH_DEFAULTS), true);
    assert.equal(WORKBENCH_DEFAULTS.storageScope, 'local');
    assert.equal(WORKBENCH_DEFAULTS.detailsPathPrefix, '/details/');
    assert.equal(WORKBENCH_DEFAULTS.streamFormat, CATALOG_STREAM_FORMAT.DASH);
  });
});
