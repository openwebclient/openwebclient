import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

import {
  buildPublishPlan,
  executePublishPlan,
} from '@build-once-spa/npm-publisher';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const PACKAGES_DIR = path.join(REPO_ROOT, 'packages');

describe('Workspace Package Structure & Injectable Registry Publishing', () => {
  it('mirrors all 24 granular @openwebclient/* packages directly under packages/ and publishes topologically', async () => {
    const published = new Map<string, Record<string, unknown>>();
    const server = http.createServer((req, res) => {
      const pkgName = decodeURIComponent((req.url || '/').slice(1));
      const versions = published.get(pkgName);
      if (!versions) {
        res.writeHead(404, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ name: pkgName, versions }));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const registryUrl = `http://127.0.0.1:${addr.port}/`;

    try {
      const plan = await buildPublishPlan({
        packagesDir: PACKAGES_DIR,
        registryUrl,
        scope: '@openwebclient',
      });
      assert.equal(plan.ok, true, JSON.stringify(plan.entries, null, 2));
      assert.equal(plan.counts.total, 24);
      assert.equal(plan.counts.publish, 24);

      const order = plan.entries.map((e) => e.name);
      assert.ok(order.indexOf('@openwebclient/data-types') < order.indexOf('@openwebclient/core'));
      assert.ok(order.indexOf('@openwebclient/math') < order.indexOf('@openwebclient/core'));
      assert.ok(order.indexOf('@openwebclient/math') < order.indexOf('@openwebclient/platform'));
      assert.ok(order.indexOf('@openwebclient/primitives') < order.indexOf('@openwebclient/ui-kit'));
      assert.ok(order.indexOf('@openwebclient/ui-tokens') < order.indexOf('@openwebclient/ui-kit'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-chrome'));
      assert.ok(order.indexOf('@openwebclient/backend-contract') < order.indexOf('@openwebclient/backend-jellyfin'));
      assert.ok(order.indexOf('@openwebclient/backend-contract') < order.indexOf('@openwebclient/client-env-config'));
      assert.ok(order.indexOf('@openwebclient/media-core') < order.indexOf('@openwebclient/media-shaka'));
      assert.ok(order.indexOf('@openwebclient/media-core') < order.indexOf('@openwebclient/ui-player'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-catalog'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-admin'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-live'));
      assert.ok(order.indexOf('@openwebclient/media-books') < order.indexOf('@openwebclient/ui-books'));
      assert.ok(order.indexOf('@openwebclient/media-core') < order.indexOf('@openwebclient/ui-music'));
      assert.equal(order.includes('@openwebclient/all'), false);
      assert.equal(order.includes('@openwebclient/ui-ecosystem'), false);

      const mediaCorePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'media-core', 'package.json'), 'utf8'));
      const mediaShakaPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'media-shaka', 'package.json'), 'utf8'));
      assert.equal(mediaCorePkg.dependencies['shaka-player'], undefined);
      assert.ok(mediaShakaPkg.dependencies['shaka-player']);

      const corePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'core', 'package.json'), 'utf8'));
      const mathPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'math', 'package.json'), 'utf8'));
      const tokensPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-tokens', 'package.json'), 'utf8'));
      const livePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-live', 'package.json'), 'utf8'));
      const booksPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-books', 'package.json'), 'utf8'));
      const playerPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-player', 'package.json'), 'utf8'));
      const catalogPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-catalog', 'package.json'), 'utf8'));
      const appKitPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'app-kit', 'package.json'), 'utf8'));
      assert.ok(corePkg.dependencies['@build-once-spa/client-router']);
      assert.ok(corePkg.exports['./consent'] && corePkg.exports['./ssr']);
      assert.ok(mathPkg.exports['./scalar'] && mathPkg.exports['./geometry'] && mathPkg.exports['./scroll'] && mathPkg.exports['./stats']);
      assert.ok(tokensPkg.exports['./motion'] && tokensPkg.exports['./surfaces']);
      assert.ok(livePkg.exports['./live-tv'] && livePkg.exports['./syncplay']);
      assert.ok(livePkg.exports['./syncplay'].import.endsWith('SbcSyncPlayPanel.js'));
      assert.ok(booksPkg.exports['./reader']);
      assert.ok(playerPkg.exports['./cast'] && playerPkg.exports['./subtitle-previewer']);
      assert.ok(catalogPkg.exports['./photos'] && catalogPkg.exports['./community'] && catalogPkg.exports['./downloads']);
      assert.ok(appKitPkg.exports['./shell'] && appKitPkg.exports['./devtools'] && appKitPkg.exports['./security']);

      // Filesystem-to-package bijection: SbcAuthGate lives directly in packages/ui-catalog/src/account/
      const authGateSrc = await fs.readFile(
        path.join(PACKAGES_DIR, 'ui-catalog', 'src', 'account', 'SbcAuthGate.ts'),
        'utf8',
      );
      assert.ok(authGateSrc.includes('@openwebclient/primitives/qr'));
      assert.ok(authGateSrc.includes('@openwebclient/ui-kit/dom-utils'));

      const authGateJs = await fs.readFile(
        path.join(PACKAGES_DIR, 'ui-catalog', 'dist', 'account', 'SbcAuthGate.js'),
        'utf8',
      );
      assert.ok(authGateJs.includes('@openwebclient/primitives/qr'));
      assert.ok(authGateJs.includes('@openwebclient/ui-kit/dom-utils'));

      const report = await executePublishPlan(plan, {
        dryRun: false,
        runner: async (_cmd, _args, opts) => {
          const pkg = JSON.parse(await fs.readFile(path.join(opts.cwd, 'package.json'), 'utf8'));
          published.set(pkg.name, { [pkg.version]: pkg });
          return { ok: true, code: 0, stdout: 'ok', stderr: '' };
        },
      });
      assert.equal(report.ok, true);
      assert.equal(report.results.filter((r) => r.status === 'published').length, 24);

      const secondPlan = await buildPublishPlan({
        packagesDir: PACKAGES_DIR,
        registryUrl,
        scope: '@openwebclient',
      });
      assert.equal(secondPlan.ok, true);
      assert.equal(secondPlan.counts.skipExisting, 24);
      assert.equal(secondPlan.counts.publish, 0);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
