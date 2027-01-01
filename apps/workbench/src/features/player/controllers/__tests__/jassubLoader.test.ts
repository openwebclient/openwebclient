import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadWorkbenchJassubConstructor, resolveJassubAssetUrl } from '../jassubLoader.ts';

describe('workbench jassubLoader', () => {
  it('resolves bundled jassub asset URLs and lazily loads the JASSUB adapter constructor', async () => {
    const workerUrl = resolveJassubAssetUrl('worker.js');
    const wasmUrl = resolveJassubAssetUrl('jassub-worker.wasm');
    assert.ok(workerUrl.endsWith('assets/jassub/worker.js'));
    assert.ok(wasmUrl.endsWith('assets/jassub/jassub-worker.wasm'));

    const Ctor = await loadWorkbenchJassubConstructor();
    assert.equal(typeof Ctor, 'function');
  });
});
