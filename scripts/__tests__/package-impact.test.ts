import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computePackageImpact } from '../package-impact.ts';

describe('package-impact', () => {
  it('resolves package ownership and downstream dependency fan-out', async () => {
    const impact = await computePackageImpact('@openwebclient/ui-player');
    assert.ok(impact);
    assert.equal(impact.ownerPackage, '@openwebclient/ui-player');
    assert.equal(impact.packageDirectory, 'packages/ui-player');
    assert.ok(impact.directDownstreamPackages.includes('@openwebclient/ui-ecosystem'));
    assert.ok(impact.allAffectedDownstreamPackages.includes('@openwebclient/all'));

    const missing = await computePackageImpact('@openwebclient/nonexistent-pkg');
    assert.equal(missing, null);
  });
});
