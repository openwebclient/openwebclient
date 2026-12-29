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
  it('mirrors all 34 granular @openwebclient/* packages directly under packages/ and publishes topologically', async () => {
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
      assert.equal(plan.counts.total, 34);
      assert.equal(plan.counts.publish, 34);

      const order = plan.entries.map((e) => e.name);
      assert.ok(order.indexOf('@openwebclient/data-types') < order.indexOf('@openwebclient/core'));
      assert.ok(order.indexOf('@openwebclient/data-types') < order.indexOf('@openwebclient/media-parsers'));
      assert.ok(order.indexOf('@openwebclient/media-parsers') < order.indexOf('@openwebclient/media-core'));
      assert.ok(order.indexOf('@openwebclient/media-parsers') < order.indexOf('@openwebclient/ui-player'));
      assert.ok(order.indexOf('@openwebclient/media-parsers') < order.indexOf('@openwebclient/ui-live'));
      assert.ok(order.indexOf('@openwebclient/data-types') < order.indexOf('@openwebclient/transport'));
      assert.ok(order.indexOf('@openwebclient/primitives') < order.indexOf('@openwebclient/transport'));
      assert.ok(order.indexOf('@openwebclient/transport') < order.indexOf('@openwebclient/backend-contract'));
      assert.ok(order.indexOf('@openwebclient/transport') < order.indexOf('@openwebclient/backend-jellyfin'));
      assert.ok(order.indexOf('@openwebclient/transport') < order.indexOf('@openwebclient/backend-ott'));
      assert.ok(order.indexOf('@openwebclient/primitives') < order.indexOf('@openwebclient/ui-kit'));
      assert.ok(order.indexOf('@openwebclient/ui-tokens') < order.indexOf('@openwebclient/ui-kit'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-chrome'));
      assert.ok(order.indexOf('@openwebclient/backend-contract') < order.indexOf('@openwebclient/backend-mock'));
      assert.ok(order.indexOf('@openwebclient/backend-mock') < order.indexOf('@openwebclient/backend-conformance'));
      assert.ok(order.indexOf('@openwebclient/backend-contract') < order.indexOf('@openwebclient/backend-jellyfin'));
      assert.ok(order.indexOf('@openwebclient/backend-contract') < order.indexOf('@openwebclient/client-env-config'));
      assert.ok(order.indexOf('@openwebclient/media-core') < order.indexOf('@openwebclient/playback-core'));
      assert.ok(order.indexOf('@openwebclient/playback-drm') < order.indexOf('@openwebclient/playback-core'));
      assert.ok(order.indexOf('@openwebclient/playback-core') < order.indexOf('@openwebclient/playback-driver-native'));
      assert.ok(order.indexOf('@openwebclient/playback-core') < order.indexOf('@openwebclient/playback-driver-shaka'));
      assert.ok(order.indexOf('@openwebclient/playback-driver-native') < order.indexOf('@openwebclient/media-shaka'));
      assert.ok(order.indexOf('@openwebclient/playback-driver-shaka') < order.indexOf('@openwebclient/media-shaka'));
      assert.ok(order.indexOf('@openwebclient/playback-drm') < order.indexOf('@openwebclient/media-shaka'));
      assert.ok(order.indexOf('@openwebclient/playback-steering') < order.indexOf('@openwebclient/media-shaka'));
      assert.ok(order.indexOf('@openwebclient/media-core') < order.indexOf('@openwebclient/ui-player'));
      assert.ok(order.indexOf('@openwebclient/subtitle-ass') < order.indexOf('@openwebclient/ui-player'));
      assert.ok(order.indexOf('@openwebclient/media-syncplay') < order.indexOf('@openwebclient/ui-live'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-catalog'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-admin'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-live'));
      assert.ok(order.indexOf('@openwebclient/media-books') < order.indexOf('@openwebclient/ui-books'));
      assert.ok(order.indexOf('@openwebclient/media-core') < order.indexOf('@openwebclient/ui-music'));
      assert.equal(order.includes('@openwebclient/all'), false);
      assert.equal(order.includes('@openwebclient/ui-ecosystem'), false);

      const mediaCorePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'media-core', 'package.json'), 'utf8'));
      const mediaShakaPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'media-shaka', 'package.json'), 'utf8'));
      const playbackDrmPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'playback-drm', 'package.json'), 'utf8'));
      const playbackSteeringPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'playback-steering', 'package.json'), 'utf8'));
      const playbackCorePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'playback-core', 'package.json'), 'utf8'));
      const playbackNativePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'playback-driver-native', 'package.json'), 'utf8'));
      const playbackShakaPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'playback-driver-shaka', 'package.json'), 'utf8'));
      assert.equal(mediaCorePkg.dependencies['shaka-player'], undefined);
      assert.equal(playbackDrmPkg.dependencies['shaka-player'], undefined);
      assert.equal(playbackSteeringPkg.dependencies['shaka-player'], undefined);
      assert.equal(playbackCorePkg.dependencies['shaka-player'], undefined);
      assert.equal(playbackNativePkg.dependencies['shaka-player'], undefined);
      assert.ok(playbackShakaPkg.dependencies['shaka-player']);
      assert.ok(mediaShakaPkg.dependencies['shaka-player']);

      const corePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'core', 'package.json'), 'utf8'));
      const tokensPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-tokens', 'package.json'), 'utf8'));
      const livePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-live', 'package.json'), 'utf8'));
      const booksPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-books', 'package.json'), 'utf8'));
      const playerPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-player', 'package.json'), 'utf8'));
      const catalogPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-catalog', 'package.json'), 'utf8'));
      const appKitPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'app-kit', 'package.json'), 'utf8'));
      assert.ok(corePkg.dependencies['@build-once-spa/client-router']);
      assert.ok(corePkg.dependencies['@build-once-spa/math']);
      assert.ok(corePkg.exports['./consent'] && corePkg.exports['./ssr']);
      assert.ok(tokensPkg.exports['./motion'] && tokensPkg.exports['./surfaces']);
      assert.ok(livePkg.exports['./live-tv'] && livePkg.exports['./syncplay']);
      assert.ok(livePkg.exports['./syncplay'].import.endsWith('SbcSyncPlayPanel.js'));
      assert.ok(booksPkg.exports['./reader']);
      assert.ok(playerPkg.exports['./cast'] && playerPkg.exports['./subtitle-previewer'] && playerPkg.exports['./episode-drawer'] && playerPkg.exports['./source-launcher'] && playerPkg.exports['./next-episode'] && playerPkg.exports['./qos-hud'] && playerPkg.exports['./subtitles'] && playerPkg.exports['./shortcuts'] && playerPkg.exports['./theater']);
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
      assert.equal(report.results.filter((r) => r.status === 'published').length, 34);

      const secondPlan = await buildPublishPlan({
        packagesDir: PACKAGES_DIR,
        registryUrl,
        scope: '@openwebclient',
      });
      assert.equal(secondPlan.ok, true);
      assert.equal(secondPlan.counts.skipExisting, 34);
      assert.equal(secondPlan.counts.publish, 0);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('hardens tarball files, tsconfig __fixtures__ exclusions, and eliminates wildcard exports across all 23 packages', async () => {
    const requiredPkgExclusions = [
      '!dist/**/__tests__/**',
      '!dist/**/__fixtures__/**',
      '!dist/**/*.test.*',
      '!dist/**/*.spec.*',
      '!dist/**/*.tsbuildinfo',
      '!dist/**/*.map',
    ];
    const dirEntries = await fs.readdir(PACKAGES_DIR, { withFileTypes: true });
    const pkgDirs = dirEntries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
    assert.equal(pkgDirs.length, 34);

    for (const dir of pkgDirs) {
      const pkgRaw: unknown = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, dir, 'package.json'), 'utf8'));
      assert.ok(pkgRaw && typeof pkgRaw === 'object');
      const files = 'files' in pkgRaw && Array.isArray(pkgRaw.files) ? pkgRaw.files : [];
      const exportsMap = 'exports' in pkgRaw && pkgRaw.exports && typeof pkgRaw.exports === 'object' ? pkgRaw.exports : {};

      assert.equal(files.includes('src'), false, `${dir}/package.json must not pack src/`);
      for (const excl of requiredPkgExclusions) {
        assert.ok(files.includes(excl), `${dir}/package.json missing defensive exclusion ${excl}`);
      }
      for (const key of Object.keys(exportsMap)) {
        assert.equal(key.includes('*'), false, `${dir}/package.json must not declare wildcard export "${key}"`);
      }

      const tcRaw: unknown = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, dir, 'tsconfig.json'), 'utf8'));
      assert.ok(tcRaw && typeof tcRaw === 'object');
      const exclude = 'exclude' in tcRaw && Array.isArray(tcRaw.exclude) ? tcRaw.exclude : [];
      assert.ok(
        exclude.some((item) => typeof item === 'string' && item.includes('__fixtures__')),
        `${dir}/tsconfig.json must exclude __fixtures__`,
      );
    }

    const rootPkgRaw: unknown = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    assert.ok(rootPkgRaw && typeof rootPkgRaw === 'object');
    const rootFiles = 'files' in rootPkgRaw && Array.isArray(rootPkgRaw.files) ? rootPkgRaw.files : [];
    assert.equal(rootFiles.includes('src'), false, 'root package.json must not pack src/');
    assert.equal('private' in rootPkgRaw, false, 'root package.json must remain publishable until companion PR merges');
    for (const excl of ['!dist-lib/**/__tests__/**', '!dist-lib/**/__fixtures__/**', '!dist-lib/**/*.test.*', '!dist-lib/**/*.spec.*', '!dist-lib/**/*.map']) {
      assert.ok(rootFiles.includes(excl), `root package.json missing defensive exclusion ${excl}`);
    }
  });
});
