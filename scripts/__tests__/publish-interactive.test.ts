import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveTargets } from '../publish-interactive.ts';

describe('publish-interactive', () => {
  it('resolves topological package publish targets ending with the root umbrella package', async () => {
    const targets = await resolveTargets();
    assert.ok(targets.length >= 14);
    assert.equal(targets.at(-1)?.name, 'shared-browser-client-components');
    assert.ok(targets.some((t) => t.name === '@openwebclient/primitives'));
    assert.ok(targets.some((t) => t.name === '@openwebclient/ui-player'));
    assert.ok(targets.some((t) => t.name === '@openwebclient/ui-account'));
    assert.ok(targets.some((t) => t.name === '@openwebclient/ui-player-chrome'));
    assert.ok(targets.some((t) => t.name === '@openwebclient/ui-reader'));
    assert.ok(targets.some((t) => t.name === '@openwebclient/ui-catalog'));
    assert.equal(targets.some((t) => t.name === '@openwebclient/ui-admin'), false);
    assert.equal(targets.some((t) => t.name === '@openwebclient/ui-ecosystem'), false);
  });
});
