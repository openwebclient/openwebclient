import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  WORKBENCH_QUALIFY_ROUTES,
  WORKBENCH_QUALIFY_VIEWPORTS,
  buildQualifyArgs,
  resolveDeployCliCommand,
  resolveSpaAssetPath,
} from '../qualify-workbench.ts';

describe('scripts/qualify-workbench', () => {
  it('targets all 11 Workbench routes and 3 viewports with --allow-mocks publicDomainStreams', () => {
    assert.equal(WORKBENCH_QUALIFY_ROUTES.length, 11);
    assert.equal(WORKBENCH_QUALIFY_VIEWPORTS.length, 3);
    const args = buildQualifyArgs('http://127.0.0.1:4173', '/tmp/dist', ['--json']);
    assert.ok(args.includes('qualify'));
    assert.ok(args.includes('--allow-mocks'));
    assert.ok(args.includes('publicDomainStreams'));
    assert.ok(args.includes('--json'));
  });

  it('resolves static files and falls back to index.html for SPA routes', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'owc-qualify-test-'));
    try {
      await fs.writeFile(path.join(tmpDir, 'index.html'), '<html><body>spa</body></html>', 'utf8');
      await fs.writeFile(path.join(tmpDir, 'app.js'), 'console.log(1);', 'utf8');

      assert.equal(resolveSpaAssetPath(tmpDir, '/app.js'), path.join(tmpDir, 'app.js'));
      assert.equal(resolveSpaAssetPath(tmpDir, '/comics'), path.join(tmpDir, 'index.html'));
      assert.equal(resolveSpaAssetPath(tmpDir, '/../../etc/passwd'), path.join(tmpDir, 'index.html'));
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('resolves DEPLOY_CLI_BIN -> local node_modules/.bin/build-once-spa -> global build-once-spa', () => {
    const fromEnv = resolveDeployCliCommand('/repo', { DEPLOY_CLI_BIN: '/opt/deploy-cli/bin/cli.mjs' }, () => true);
    assert.deepEqual(fromEnv, { cmd: process.execPath, prefixArgs: ['/opt/deploy-cli/bin/cli.mjs'] });

    const fromLocal = resolveDeployCliCommand('/repo', {}, (p) => p === '/repo/node_modules/.bin/build-once-spa');
    assert.deepEqual(fromLocal, { cmd: '/repo/node_modules/.bin/build-once-spa', prefixArgs: [] });

    const fromGlobal = resolveDeployCliCommand('/repo', {}, () => false);
    assert.deepEqual(fromGlobal, { cmd: 'build-once-spa', prefixArgs: [] });
  });
});
