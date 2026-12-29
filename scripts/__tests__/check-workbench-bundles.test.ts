import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { checkWorkbenchBundles } from '../check-workbench-bundles.ts';

describe('checkWorkbenchBundles', () => {
  it('passes when eager boot is <= 55KB, core-runtime is preloaded, and lazy packages stay in dynamic chunks', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'owc-container-pass-'));
    try {
      await fs.mkdir(path.join(tmp, 'dist', 'assets'), { recursive: true });
      await fs.writeFile(
        path.join(tmp, 'dist', 'index.html'),
        '<script>window.__BUILD_ONCE_RESOLVE_ASSET__=function(p){return "/"+p};</script><script>(function(){var r=window.__BUILD_ONCE_RESOLVE_ASSET__;["assets/core-runtime-abc.js"].forEach(function(h){var l=document.createElement("link");l.rel="modulepreload";l.href=r(h);});})();</script><script type="module" src="assets/workbench-app.123.js"></script>',
      );
      await fs.writeFile(path.join(tmp, 'dist', 'assets', 'workbench-app.123.js'), 'export const ok = true;');
      await fs.writeFile(path.join(tmp, 'dist', 'assets', 'core-runtime-abc.js'), 'export const core = 1;');
      await fs.writeFile(
        path.join(tmp, 'dist', 'bundle-manifest.json'),
        JSON.stringify({
          entry: 'assets/workbench-app.123.js',
          chunks: [
            { fileName: 'assets/workbench-app.123.js', imports: ['assets/core-runtime-abc.js'], moduleIds: ['apps/workbench/src/main.ts'] },
            { fileName: 'assets/core-runtime-abc.js', imports: [], moduleIds: ['packages/core/dist/index.js'] },
            { fileName: 'assets/player-lazy.js', imports: [], moduleIds: ['packages/ui-player/dist/index.js'] },
          ],
        }),
      );

      const report = await checkWorkbenchBundles(tmp, 55);
      assert.equal(report.ok, true);
      assert.equal(report.violations.length, 0);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('fails when a forbidden lazy package reaches eager boot or modulepreload is missing', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'owc-container-fail-'));
    try {
      await fs.mkdir(path.join(tmp, 'dist', 'assets'), { recursive: true });
      await fs.writeFile(path.join(tmp, 'dist', 'index.html'), '<script type="module" src="assets/workbench-app.123.js"></script>');
      await fs.writeFile(path.join(tmp, 'dist', 'assets', 'workbench-app.123.js'), 'export const ok = true;');
      await fs.writeFile(
        path.join(tmp, 'dist', 'bundle-manifest.json'),
        JSON.stringify({
          entry: 'assets/workbench-app.123.js',
          chunks: [{ fileName: 'assets/workbench-app.123.js', imports: [], moduleIds: ['packages/playback-driver-shaka/dist/index.js'] }],
        }),
      );

      const report = await checkWorkbenchBundles(tmp, 55);
      assert.equal(report.ok, false);
      assert.equal(report.violations.length, 2);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('fails when static relative <link rel="modulepreload" href="assets/..."> is emitted', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'owc-container-static-preload-'));
    try {
      await fs.mkdir(path.join(tmp, 'dist', 'assets'), { recursive: true });
      await fs.writeFile(
        path.join(tmp, 'dist', 'index.html'),
        '<link rel="modulepreload" href="assets/core-runtime-abc.js"><script type="module" src="assets/workbench-app.123.js"></script>',
      );
      await fs.writeFile(path.join(tmp, 'dist', 'assets', 'workbench-app.123.js'), 'export const ok = true;');
      await fs.writeFile(path.join(tmp, 'dist', 'assets', 'core-runtime-abc.js'), 'export const core = 1;');
      await fs.writeFile(
        path.join(tmp, 'dist', 'bundle-manifest.json'),
        JSON.stringify({
          entry: 'assets/workbench-app.123.js',
          chunks: [
            { fileName: 'assets/workbench-app.123.js', imports: ['assets/core-runtime-abc.js'], moduleIds: ['apps/workbench/src/main.ts'] },
            { fileName: 'assets/core-runtime-abc.js', imports: [], moduleIds: ['packages/core/dist/index.js'] },
          ],
        }),
      );

      const report = await checkWorkbenchBundles(tmp, 55);
      assert.equal(report.ok, false);
      assert.ok(report.violations.some((v) => v.includes('Static relative')));
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
