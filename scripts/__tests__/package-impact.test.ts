import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computePackageImpact } from '../package-impact.ts';

describe('package-impact', () => {
  it('resolves package ownership and flattened downstream dependency fan-out', async () => {
    const mediaImpact = await computePackageImpact('@openwebclient/media-core');
    assert.ok(mediaImpact);
    assert.equal(mediaImpact.ownerPackage, '@openwebclient/media-core');
    assert.equal(mediaImpact.packageDirectory, 'packages/media-core');
    assert.ok(mediaImpact.directDownstreamPackages.includes('@openwebclient/ui-player'));
    assert.ok(mediaImpact.allAffectedDownstreamPackages.includes('@openwebclient/ui-player'));

    const leafImpact = await computePackageImpact('@openwebclient/ui-player');
    assert.ok(leafImpact);
    assert.ok(leafImpact.upstreamInternalDeps.includes('@openwebclient/media-core'));
    assert.deepEqual(leafImpact.directDownstreamPackages, []);

    const missing = await computePackageImpact('@openwebclient/nonexistent-pkg');
    assert.equal(missing, null);
  });
});
