import assert from 'node:assert/strict';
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
      assert.equal(TV_BUDGETS_GZIP_KB.corePlusPlatform, 55);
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
});
