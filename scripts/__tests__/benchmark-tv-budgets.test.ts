import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { measureJsDirectory, resolveTvBudgetMode, runTvBudgetBenchmark, TV_BUDGETS_GZIP_KB } from '../benchmark-tv-budgets.ts';

describe('benchmark-tv-budgets', () => {
  it('measures raw and gzip sizes while ignoring __tests__ and __fixtures__', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'owc-tv-bench-'));
    try {
      await fs.mkdir(path.join(tmpDir, '__tests__'), { recursive: true });
      await fs.mkdir(path.join(tmpDir, 'nested'), { recursive: true });
      await fs.writeFile(path.join(tmpDir, 'a.js'), 'export const a = 1;\n');
      await fs.writeFile(path.join(tmpDir, 'nested', 'b.js'), 'export const b = 2;\n');
      await fs.writeFile(path.join(tmpDir, '__tests__', 'ignored.js'), 'export const ignored = true;\n');
      await fs.writeFile(path.join(tmpDir, 'ignore.d.ts'), 'export declare const a: number;\n');

      const metrics = await measureJsDirectory(tmpDir);
      assert.equal(metrics.files, 2);
      assert.ok(metrics.rawBytes > 0);
      assert.ok(metrics.gzipBytes > 0);
      assert.deepEqual(TV_BUDGETS_GZIP_KB, {
        core: 30,
        platform: 25,
        corePlusPlatform: 55,
        backend: 50,
        media: 50,
        chrome: 40,
        components: 165,
        fullLibrary60Components: 320,
      });
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('evaluates budget compliance against a workspace package tree and isolates devHarness packages', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'owc-tv-root-'));
    try {
      await fs.mkdir(path.join(tmpRoot, 'packages', 'core', 'dist'), { recursive: true });
      await fs.writeFile(path.join(tmpRoot, 'packages', 'core', 'dist', 'index.js'), 'export const ok = true;\n');
      await fs.mkdir(path.join(tmpRoot, 'packages', 'backend-mock', 'dist'), { recursive: true });
      await fs.writeFile(path.join(tmpRoot, 'packages', 'backend-mock', 'dist', 'mock.js'), 'export const mock = true;\n');
      await fs.mkdir(path.join(tmpRoot, 'packages', 'backend-conformance', 'dist'), { recursive: true });
      await fs.writeFile(path.join(tmpRoot, 'packages', 'backend-conformance', 'dist', 'suite.js'), 'export const suite = true;\n');

      const report = await runTvBudgetBenchmark(tmpRoot);
      assert.equal(report.ok, true);
      assert.deepEqual(report.violations, []);
      assert.equal(report.domains.core.files, 1);
      assert.equal(report.domains.backend.files, 0);
      assert.equal(report.fullLibrary.files, 1);
      assert.equal(report.devHarness.files, 2);
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });

  it('defaults TV_BUDGET_MODE to enforce and allows explicit warn override', () => {
    assert.equal(resolveTvBudgetMode(undefined), 'enforce');
    assert.equal(resolveTvBudgetMode('enforce'), 'enforce');
    assert.equal(resolveTvBudgetMode('warn'), 'warn');
  });

  it('reports per-domain violations when backend or chrome exceeds its Smart TV ceiling', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'owc-tv-viol-'));
    try {
      await fs.mkdir(path.join(tmpRoot, 'packages', 'ui-chrome', 'dist'), { recursive: true });
      // Incompressible random hex payload (~64 KB gzipped) exceeding the 40 KB chrome ceiling.
      const hex = crypto.randomBytes(64 * 1024).toString('hex');
      await fs.writeFile(
        path.join(tmpRoot, 'packages', 'ui-chrome', 'dist', 'heavy.js'),
        `export const data = "${hex}";\n`,
      );

      const report = await runTvBudgetBenchmark(tmpRoot);
      assert.equal(report.ok, false);
      assert.ok(report.violations.some((v) => v.startsWith('chrome gzip ')));
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });
});
